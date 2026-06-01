Decisions Notes


How I hook into React's render lifecycle

- I used React.Profiler API to get render duration (actualDuration). This is the only official public API React gives for measuring how long a render takes.
- I made a custom <TrackRenders> wrapper component. It saves previous props and state in useRef, and every time component renders, it compares old vs new using my findChanges() function.
- I looked at other options but didn't use them:
  - why-did-you-render -- assignment says we can't use it, plus it patches React internals which is risky
  - React DevTools / Fiber walking -- depends on React internal structure, can break when React updates
  - useEffect timing -- this only runs after paint (commit phase), so it can't measure actual render time


How I detect wasted renders

- A "wasted" render means the component re-rendered but nothing actually changed. No prop changed, no state changed. So the output is same as before -- it did unnecessary work.
- I compare every prop and state value using Object.is(). This is the same check React.memo uses internally. It's fast -- O(n) where n is just number of keys.
- I didn't use deep equality (checking inside nested objects) because that would be too slow and would defeat the purpose of a profiling tool.


How I find which prop/state/context changed

- My findChanges(prev, next) function goes through all keys in the old and new objects. If Object.is(prev[key], next[key]) returns false, that key changed. I save both old and new values.
- Previous values are stored in useRef so storing them doesn't cause any extra renders.
- When you tap a component in the overlay, the drill-down shows a dynamic message built from actual render data. Like "2 props changed (style, count)" -- this is not a static string, it's generated from whatever actually changed.


How I guarantee zero cost when enabled=false

- When you pass enabled={false} to <RenderProfiler>, it just returns <>{children}</> -- a plain Fragment, nothing else.
- No engine is created. No context provider is mounted. No overlay is rendered. Nothing extra runs.
- <TrackRenders> and useRenderTracker check if context is null. If yes, they return immediately without doing any work.
- I wrote a benchmark test (200 iterations) and the overhead is less than 0.1ms compared to no profiler at all.


How the overlay updates without causing app re-renders

- The overlay runs setInterval every 500ms and polls the engine for latest data. It updates its own state only.
- The engine stores everything in plain JavaScript objects and maps -- not in React state. So when a render event is recorded, it never triggers any React update.
- The overlay sits in a separate tree from the app components. When overlay re-renders, app components don't re-render.
- For the visual highlight (colored border flash), I use callback refs instead of state, so flashing a border doesn't cause a state update.


What breaks first at scale (1000+ components, 60fps)

- Event volume: 1000 components at 60fps means 60,000 events per second. In a 10-second window that's 600K events sitting in memory. To fix this I would use a ring buffer or sample every Nth render.
- Snapshot computation: Going through 600K events every 500ms is expensive. To fix this I would keep running totals instead of recalculating everything from scratch.
- Memory: Each event stores prop change details which adds up fast. To fix this I would put a global cap on total events stored.
- Overlay rendering: Showing top 5 rows every 500ms is fine, but if the list grows bigger it would cause jank. To fix this I would use a virtualized list and throttle the update rate.


Where I used AI and what I fixed

- AI helped me with: setting up the project structure, generating boilerplate code for overlay UI components, and writing initial test cases.
- But I had to fix several things AI got wrong:
  - PanResponder drag handling -- AI used old deprecated API patterns for handling offsets. I rewrote the drag logic properly.
  - TypeScript types -- AI put "any" type in many places. I went through and replaced all of them with proper typed definitions.
  - findChanges function -- AI wrote it using JSON.stringify to compare values. That's slow and it breaks when you have functions or circular references in your objects. I rewrote it to use Object.is instead.
  - React.Profiler onRender callback -- AI used the older 7-parameter function signature. I updated it to match the current React API.
