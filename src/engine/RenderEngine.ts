/**
 * RenderEngine — the core aggregation and tracking engine.
 * Pure TypeScript, no React or React Native dependency.
 * Testable in isolation.
 */
import {
  RenderEvent,
  RenderStats,
  RenderSnapshot,
  ProfilerConfig,
} from '../types';

const DEFAULT_WINDOW_MS = 10_000;
const DEFAULT_MAX_RENDERS = 20;

export class RenderEngine {
  private events: RenderEvent[] = [];
  private componentMap: Map<string, RenderEvent[]> = new Map();
  private windowMs: number;
  private maxRendersPerComponent: number;
  private renderTimestamps: number[] = [];

  // Incremental stats cache — updated on each recordRender, avoids full re-scan
  private statsCache: Map<string, RenderStats> = new Map();
  private statsDirty = true;

  constructor(options?: ProfilerConfig) {
    this.windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;
    this.maxRendersPerComponent = options?.maxRendersPerComponent ?? DEFAULT_MAX_RENDERS;
  }

  /** Record a new render event */
  recordRender(event: RenderEvent): void {
    this.events.push(event);
    this.renderTimestamps.push(event.timestamp);
    this.statsDirty = true;

    const existing = this.componentMap.get(event.componentName);
    if (existing) {
      existing.push(event);
      // Trim to maxRendersPerComponent
      if (existing.length > this.maxRendersPerComponent) {
        existing.splice(0, existing.length - this.maxRendersPerComponent);
      }
    } else {
      this.componentMap.set(event.componentName, [event]);
    }
  }

  /** Prune events outside the aggregation window */
  private pruneOldEvents(now: number): void {
    const cutoff = now - this.windowMs;

    // Prune global events
    let pruneIdx = 0;
    while (pruneIdx < this.events.length && this.events[pruneIdx].timestamp < cutoff) {
      pruneIdx++;
    }
    if (pruneIdx > 0) {
      this.events.splice(0, pruneIdx);
      this.statsDirty = true;
    }

    // Prune render timestamps for RPS calculation (1-second window)
    const rpsCutoff = now - 1000;
    let rpsIdx = 0;
    while (rpsIdx < this.renderTimestamps.length && this.renderTimestamps[rpsIdx] < rpsCutoff) {
      rpsIdx++;
    }
    if (rpsIdx > 0) {
      this.renderTimestamps.splice(0, rpsIdx);
    }
  }

  /** Get aggregated stats for all components within the window */
  private getComponentStats(now: number): Map<string, RenderStats> {
    const cutoff = now - this.windowMs;
    const rpsCutoff = now - 1000;
    const statsMap = new Map<string, RenderStats>();

    for (const event of this.events) {
      if (event.timestamp < cutoff) {
        continue;
      }
      let stats = statsMap.get(event.componentName);
      if (!stats) {
        stats = {
          componentName: event.componentName,
          renderCount: 0,
          totalDuration: 0,
          wastedCount: 0,
          rendersPerSecond: 0,
          renders: [],
        };
        statsMap.set(event.componentName, stats);
      }
      stats.renderCount++;
      stats.totalDuration += event.duration;
      if (event.wasted) {
        stats.wastedCount++;
      }
      if (event.timestamp >= rpsCutoff) {
        stats.rendersPerSecond++;
      }
    }

    // Attach the per-component render history
    for (const [name, stats] of statsMap) {
      const history = this.componentMap.get(name);
      if (history) {
        stats.renders = history.slice();
      }
    }

    return statsMap;
  }

  /** Take a snapshot of the current profiler state */
  getSnapshot(now?: number): RenderSnapshot {
    const currentTime = now ?? Date.now();
    this.pruneOldEvents(currentTime);

    // Only recompute component stats when data has changed
    if (this.statsDirty) {
      this.statsCache = this.getComponentStats(currentTime);
      this.statsDirty = false;
    }

    const allComponents = this.statsCache;
    const componentArray = Array.from(allComponents.values());

    // Use a single pass to find top-5 for each category instead of 3 full sorts
    const topByCount = topN(componentArray, 5, (a, b) => b.renderCount - a.renderCount);
    const topByDuration = topN(componentArray, 5, (a, b) => b.totalDuration - a.totalDuration);
    const topByRendersPerSecond = topN(
      componentArray.filter(s => s.rendersPerSecond > 0),
      5,
      (a, b) => b.rendersPerSecond - a.rendersPerSecond,
    );

    let totalWastedRenders = 0;
    for (const stats of componentArray) {
      totalWastedRenders += stats.wastedCount;
    }

    return {
      rendersPerSecond: this.renderTimestamps.length,
      topByCount,
      topByDuration,
      topByRendersPerSecond,
      totalWastedRenders,
      allComponents,
    };
  }

  /** Get render history for a specific component */
  getComponentRenders(componentName: string): RenderEvent[] {
    return this.componentMap.get(componentName)?.slice() ?? [];
  }

  /** Clear all data */
  reset(): void {
    this.events = [];
    this.componentMap.clear();
    this.renderTimestamps = [];
    this.statsCache.clear();
    this.statsDirty = true;
  }
}

/** Extract top N items without sorting the full array */
function topN<T>(arr: T[], n: number, compare: (a: T, b: T) => number): T[] {
  if (arr.length <= n) {
    return arr.slice().sort(compare);
  }
  const result = arr.slice(0, n).sort(compare);
  for (let i = n; i < arr.length; i++) {
    if (compare(arr[i], result[n - 1]) < 0) {
      result[n - 1] = arr[i];
      // Re-sort the small result array to maintain order
      result.sort(compare);
    }
  }
  return result;
}
