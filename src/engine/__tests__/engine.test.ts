/**
 * Unit tests for the RenderProfiler engine.
 * Tests the core profiling logic (diffing, aggregation, wasted render detection)
 * without any React Native dependency.
 */
import {RenderEngine} from '../RenderEngine';
import {findChanges, isWastedRender} from '../changeDetector';
import type {RenderEvent} from '../../types';

function makeEvent(
  overrides: Partial<RenderEvent> & {componentName: string},
): RenderEvent {
  return {
    timestamp: Date.now(),
    duration: 1,
    wasted: false,
    changedProps: [],
    changedState: [],
    changedContext: [],
    ...overrides,
  };
}

describe('findChanges', () => {
  it('returns empty array when both objects are identical by reference', () => {
    const obj = {a: 1, b: 'hello'};
    expect(findChanges(obj, obj)).toEqual([]);
  });

  it('detects changed, added, and removed keys', () => {
    const prev = {a: 1, b: 2, c: 3};
    const next = {a: 1, b: 99, d: 4};
    const changes = findChanges(prev, next);

    const keys = changes.map(c => c.key).sort();
    expect(keys).toEqual(['b', 'c', 'd']);

    const bChange = changes.find(c => c.key === 'b');
    expect(bChange?.oldValue).toBe(2);
    expect(bChange?.newValue).toBe(99);

    const cChange = changes.find(c => c.key === 'c');
    expect(cChange?.oldValue).toBe(3);
    expect(cChange?.newValue).toBeUndefined();

    const dChange = changes.find(c => c.key === 'd');
    expect(dChange?.oldValue).toBeUndefined();
    expect(dChange?.newValue).toBe(4);
  });

  it('detects reference changes in object values (e.g., new array)', () => {
    const arr1 = [1, 2, 3];
    const arr2 = [1, 2, 3]; // same content, different reference
    const prev = {items: arr1};
    const next = {items: arr2};
    const changes = findChanges(prev, next);
    expect(changes.length).toBe(1);
    expect(changes[0].key).toBe('items');
  });

  it('returns all keys as new when prev is null', () => {
    const next = {x: 10, y: 20};
    const changes = findChanges(null, next);
    expect(changes.length).toBe(2);
    expect(changes.every(c => c.oldValue === undefined)).toBe(true);
  });

  it('handles NaN with Object.is', () => {
    const prev = {val: NaN};
    const next = {val: NaN};
    expect(findChanges(prev, next)).toEqual([]);
  });
});

describe('isWastedRender', () => {
  it('returns true when no props or state changed', () => {
    const props = {a: 1, b: 'hello'};
    expect(isWastedRender(props, props, null, null)).toBe(true);
  });

  it('returns false when a prop changed', () => {
    expect(isWastedRender({a: 1}, {a: 2}, null, null)).toBe(false);
  });

  it('returns false when state changed', () => {
    const props = {a: 1};
    expect(isWastedRender(props, props, {count: 0}, {count: 1})).toBe(false);
  });

  it('returns true for identical object references in both props and state', () => {
    const props = {x: 'test'};
    const state = {open: true};
    expect(isWastedRender(props, props, state, state)).toBe(true);
  });
});

describe('RenderEngine', () => {
  let engine: RenderEngine;

  beforeEach(() => {
    engine = new RenderEngine({windowMs: 10000, maxRendersPerComponent: 20});
  });

  it('records renders and produces correct snapshot', () => {
    const now = Date.now();
    engine.recordRender(
      makeEvent({componentName: 'CompA', timestamp: now, duration: 2}),
    );
    engine.recordRender(
      makeEvent({componentName: 'CompA', timestamp: now + 10, duration: 3}),
    );
    engine.recordRender(
      makeEvent({componentName: 'CompB', timestamp: now + 20, duration: 12}),
    );

    const snap = engine.getSnapshot(now + 50);
    expect(snap.topByCount.length).toBe(2);
    expect(snap.topByCount[0].componentName).toBe('CompA');
    expect(snap.topByCount[0].renderCount).toBe(2);
    expect(snap.topByDuration[0].componentName).toBe('CompB');
    // All events within 1 second, so per-component RPS should match render counts
    expect(snap.topByRendersPerSecond[0].componentName).toBe('CompA');
    expect(snap.topByRendersPerSecond[0].rendersPerSecond).toBe(2);
  });

  it('counts wasted renders correctly in aggregation', () => {
    const now = Date.now();
    engine.recordRender(
      makeEvent({componentName: 'Wasteful', timestamp: now, wasted: true, duration: 1}),
    );
    engine.recordRender(
      makeEvent({componentName: 'Wasteful', timestamp: now + 5, wasted: true, duration: 1}),
    );
    engine.recordRender(
      makeEvent({componentName: 'Wasteful', timestamp: now + 10, wasted: false, duration: 2}),
    );
    engine.recordRender(
      makeEvent({componentName: 'Good', timestamp: now + 15, wasted: false, duration: 1}),
    );

    const snap = engine.getSnapshot(now + 50);
    expect(snap.totalWastedRenders).toBe(2);

    const wasteful = snap.allComponents.get('Wasteful');
    expect(wasteful?.wastedCount).toBe(2);
    expect(wasteful?.renderCount).toBe(3);
  });

  it('prunes old events outside the time window', () => {
    const now = 100000;
    engine.recordRender(
      makeEvent({componentName: 'Old', timestamp: now - 15000, duration: 1}),
    );
    engine.recordRender(
      makeEvent({componentName: 'Recent', timestamp: now - 5000, duration: 1}),
    );

    const snap = engine.getSnapshot(now);
    // Old event should be pruned (outside 10s window)
    expect(snap.allComponents.has('Old')).toBe(false);
    expect(snap.allComponents.has('Recent')).toBe(true);
  });

  it('limits per-component render history to maxRendersPerComponent', () => {
    const now = Date.now();
    for (let i = 0; i < 25; i++) {
      engine.recordRender(
        makeEvent({componentName: 'Busy', timestamp: now + i, duration: 1}),
      );
    }

    const renders = engine.getComponentRenders('Busy');
    expect(renders.length).toBe(20); // maxRendersPerComponent
  });

  it('reset clears all data', () => {
    engine.recordRender(makeEvent({componentName: 'X', duration: 1}));
    engine.reset();
    const snap = engine.getSnapshot();
    expect(snap.allComponents.size).toBe(0);
    expect(snap.rendersPerSecond).toBe(0);
  });
});
