/**
 * Static UI strings for the RenderProfiler overlay.
 * Centralised for consistency and easy localisation.
 */
export const strings = {
  overlay: {
    title: '⠿ RenderProfiler',
    showButton: '🔍',
    highlightOn: '🟢',
    highlightOff: '⭕',
    helpBtn: 'ℹ️',
    minimize: '—',
    rendersPerSec: 'Renders/sec',
    wastedRenders: 'Wasted renders',
    topByCount: 'Top by Render Count',
    topByRPS: 'Renders / sec by Component',
    topByDuration: 'Top by Duration',
    wastedSuffix: 'w',
  },

  detail: {
    close: '✕',
    whyRerendered: 'Why did this component re-render?',
    lastRenderCause: 'Last Render Cause',
    propsChanged: 'Props changed:',
    stateChanged: 'State changed:',
    contextChanged: 'Context changed:',
    wastedMessage: '⚠ No detected changes — wasted render',
    noData: 'No renders recorded',
    timelinePrefix: 'Render Timeline (last ',
    wastedBadge: 'WASTED',
    durationUnit: 'ms',
    reasonUnknown: 'First render or no previous data available.',
  },

  format: {
    undefined: 'undefined',
    null: 'null',
    function: '[Function]',
    object: '[Object]',
  },

  help: {
    title: '📖 RenderProfiler Guide',
    back: '← Back',

    whatIs:
      'RenderProfiler is a real-time debugging tool that shows which ' +
      'components re-render, how often, and whether those renders were ' +
      'necessary or wasted. It helps you find performance bottlenecks ' +
      'without leaving the app.',

    sectionsTitle: '🔲 Overlay Sections',
    sections:
      '• Renders/sec — total component renders per second\n' +
      '• Wasted renders — re-renders where nothing changed\n' +
      '• Top by Count — components that rendered the most\n' +
      '• Renders/sec by Component — hottest right now\n' +
      '• Top by Duration — slowest components',

    interactionTitle: '👆 How to Use',
    interaction:
      '• Drag the header to move the panel\n' +
      '• Tap any component → drill-down detail view\n' +
      '• Tap — to minimize, 🔍 to expand back\n' +
      '• Tap ⭕ to enable border highlights (🟢 = on)',

    colorsTitle: '🎨 Color Guide',
    colorRed: '🔴 RED border — wasted render (output unchanged)',
    colorGreen: '🟢 GREEN border — legitimate render (props/state changed)',
    colorYellow: '🟡 YELLOW text — which props changed',
    colorBlue: '🔵 BLUE text — component name & render counts',

    badgeTitle: '🏷️ Debug Badge',
    badge:
      'Each <Tracked> component shows a small inline badge:\n' +
      '• Component name (blue)\n' +
      '• ×N — total render count\n' +
      '• 🔴 dot — last render was wasted\n' +
      '• Yellow text — reason (e.g. "count" or "wasted — no changes")',

    detailTitle: '🔍 Detail View',
    detail:
      'Tap a component name in the overlay to see:\n' +
      '• Last render cause — which props/state/context changed\n' +
      '• Old → New values for each change\n' +
      '• Timeline of last 20 renders with WASTED markers',
  },
} as const;
