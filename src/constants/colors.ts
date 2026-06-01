/**
 * Centralized color palette for the RenderProfiler library.
 * Single source of truth — no hardcoded hex values in components.
 */
export const colors = {
  // Overlay panel
  overlay: {
    background: 'rgba(20, 20, 30, 0.92)',
    dragHandle: 'rgba(40, 40, 60, 0.95)',
    border: 'rgba(255,255,255,0.15)',
    borderCollapsed: 'rgba(255,255,255,0.2)',
    borderSubtle: 'rgba(255,255,255,0.1)',
    rowBorder: '#222',
    timelineBorder: '#333',
  },

  // Text hierarchy
  text: {
    primary: '#FFF',
    secondary: '#E0E0E0',
    muted: '#AAA',
    dimmed: '#666',
    label: '#CCC',
    timelineIndex: '#888',
  },

  // Semantic colors
  accent: '#4FC3F7',
  change: '#FFD700',

  // Wasted render indicators
  wasted: {
    text: '#FF4444',
    badgeBg: 'rgba(255,68,68,0.2)',
    timelineBg: 'rgba(255, 68, 68, 0.15)',
  },

  // Render highlight flash
  highlight: {
    wasted: '#FF4444',
    legitimate: '#44FF44',
  },
} as const;
