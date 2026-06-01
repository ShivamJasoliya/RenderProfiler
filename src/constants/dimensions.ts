/**
 * Layout dimensions, timing, and numeric constants for the overlay.
 */
export const dimensions = {
  overlay: {
    panelWidth: 280,
    collapsedSize: 44,
    initialX: 10,
    initialY: 60,
    maxHeightRatio: 0.85,
    borderRadius: 10,
    zIndex: 99999,
  },

  timing: {
    /** Interval (ms) for polling the engine snapshot. */
    snapshotPollMs: 500,
    /** Duration (ms) for the highlight border flash. */
    highlightFlashMs: 300,
  },

  detail: {
    /** Max scroll height for the render timeline. */
    maxTimelineHeight: 200,
    /** Max chars when stringifying an object value. */
    maxStringifyLength: 60,
  },
} as const;
