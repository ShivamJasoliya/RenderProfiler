/**
 * useRenderTracker — a hook that tracks renders of the component it's placed in.
 * Uses React.Profiler's onRender callback under the hood.
 * When profiler is disabled, this is a no-op.
 */
import {useContext, useRef, useCallback} from 'react';
import {RenderProfilerContext} from '../context/RenderProfilerContext';
import {findChanges, isWastedRender} from '../engine/changeDetector';
import type {RenderEvent} from '../types';

interface TrackerState {
  prevProps: Record<string, unknown> | null;
  prevState: Record<string, unknown> | null;
}

export function useRenderTracker(
  componentName: string,
  props: Record<string, unknown>,
  state?: Record<string, unknown>,
): void {
  const ctx = useContext(RenderProfilerContext);
  const stateRef = useRef<TrackerState>({prevProps: null, prevState: null});

  // If profiler is disabled or no context, do nothing
  if (!ctx || !ctx.enabled) {
    return;
  }

  const {engine, notifyRender} = ctx;
  const {prevProps, prevState} = stateRef.current;

  const changedProps = findChanges(prevProps, props);
  const changedState = findChanges(prevState ?? null, state ?? null);
  const wasted = prevProps !== null && isWastedRender(prevProps, props, prevState, state ?? null);

  const now = Date.now();
  // We can't measure actual render duration from a hook alone,
  // so we use a lightweight estimate. The Profiler API callback
  // provides the actual duration, which we use in ProfiledComponent.
  const event: RenderEvent = {
    componentName,
    timestamp: now,
    duration: 0, // will be overridden by Profiler callback
    wasted,
    changedProps,
    changedState: changedState,
    changedContext: [],
  };

  engine.recordRender(event);
  notifyRender(componentName, wasted, 0);

  // Save current for next render comparison
  stateRef.current = {
    prevProps: {...props},
    prevState: state ? {...state} : null,
  };
}

/**
 * onRender callback for React.Profiler.
 * Returns a memoized callback to use with <Profiler onRender={...}>.
 */
export function useRenderCallback() {
  const ctx = useContext(RenderProfilerContext);

  return useCallback(
    (
      id: string,
      _phase: 'mount' | 'update' | 'nested-update',
      actualDuration: number,
    ) => {
      if (!ctx || !ctx.enabled) {
        return;
      }
      // Update the most recent event for this component with actual duration
      const renders = ctx.engine.getComponentRenders(id);
      if (renders.length > 0) {
        const last = renders[renders.length - 1];
        last.duration = actualDuration;
        ctx.notifyRender(id, last.wasted, actualDuration);
      }
    },
    [ctx],
  );
}
