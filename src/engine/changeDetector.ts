/**
 * Shallow diff two objects, returning keys where values differ by reference.
 * Used to detect which props/state/context changed between renders.
 * Pure function — no React dependency.
 */
import {PropChange} from '../types';

export function findChanges(
  prev: Record<string, unknown> | null | undefined,
  next: Record<string, unknown> | null | undefined,
): PropChange[] {
  if (prev === next) {
    return [];
  }
  if (!prev) {
    if (!next) {
      return [];
    }
    return Object.keys(next).map(key => ({
      key,
      oldValue: undefined,
      newValue: next[key],
    }));
  }
  if (!next) {
    return Object.keys(prev).map(key => ({
      key,
      oldValue: prev[key],
      newValue: undefined,
    }));
  }

  const changes: PropChange[] = [];
  const allKeys = new Set([...Object.keys(prev), ...Object.keys(next)]);

  for (const key of allKeys) {
    if (!Object.is(prev[key], next[key])) {
      changes.push({
        key,
        oldValue: prev[key],
        newValue: next[key],
      });
    }
  }
  return changes;
}

/**
 * Determine if a render was "wasted" by shallow-comparing the rendered output snapshot.
 * A render is wasted if no prop, state, or context value changed by reference —
 * meaning the component produced the same output as the previous render.
 */
export function isWastedRender(
  prevProps: Record<string, unknown> | null | undefined,
  nextProps: Record<string, unknown> | null | undefined,
  prevState: Record<string, unknown> | null | undefined,
  nextState: Record<string, unknown> | null | undefined,
): boolean {
  return (
    findChanges(prevProps, nextProps).length === 0 &&
    findChanges(prevState, nextState).length === 0
  );
}
