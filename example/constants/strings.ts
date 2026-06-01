/**
 * Static strings for the demo app UI.
 */
export const appStrings = {
  heading: 'RenderProfiler Demo',
  counterPrefix: 'Count: ',

  goodChildLabel: 'I am stable',
  goodChildPrefix: '✓ ',

  badChildMessage:
    '⚠ Bad Child — not memo\'d, re-renders on every parent update',

  tracked: {
    counter: 'CounterSection',
    badChild: 'BadChild',
    goodChild: 'GoodChild',
    itemList: 'ItemList',
  },
} as const;
