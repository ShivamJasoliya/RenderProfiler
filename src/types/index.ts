/**
 * Core types for the RenderProfiler engine.
 * These types are pure TypeScript — no React Native dependency.
 */

/** A single recorded render event */
export interface RenderEvent {
  componentName: string;
  timestamp: number;
  duration: number;
  wasted: boolean;
  changedProps: PropChange[];
  changedState: PropChange[];
  changedContext: PropChange[];
}

/** Describes a single prop/state/context value change */
export interface PropChange {
  key: string;
  oldValue: unknown;
  newValue: unknown;
}

/** Aggregated stats for a single component */
export interface RenderStats {
  componentName: string;
  renderCount: number;
  totalDuration: number;
  wastedCount: number;
  rendersPerSecond: number;
  renders: RenderEvent[];
}

/** Snapshot of the profiler state at a point in time */
export interface RenderSnapshot {
  rendersPerSecond: number;
  topByCount: RenderStats[];
  topByDuration: RenderStats[];
  topByRendersPerSecond: RenderStats[];
  totalWastedRenders: number;
  allComponents: Map<string, RenderStats>;
}

/** Options for the profiling engine */
export interface ProfilerConfig {
  /** Time window (ms) for aggregation. Default: 10000 */
  windowMs?: number;
  /** Max renders to keep per component. Default: 20 */
  maxRendersPerComponent?: number;
}
