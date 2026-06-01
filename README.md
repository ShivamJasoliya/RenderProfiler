# RenderProfiler

A React Native render profiling library that tracks every component render in real time and surfaces information through an on-device debug overlay.

## Quick Start

```bash
# Install dependencies
npm install

# Run on iOS
cd ios && bundle install && bundle exec pod install && cd ..
npx react-native run-ios

# Run on Android
npx react-native run-android
```

## Architecture

The library is split into three separable layers:

1. **Engine** (`src/engine/`) — Pure TypeScript. Tracks render events, diffs props/state, aggregates stats, detects wasted renders. Testable without React Native.
2. **React Adapter** (`src/components/`, `src/hooks/`, `src/context/`) — React hooks and components (`<TrackRenders>`, `useRenderTracker`) that bridge the engine to React's lifecycle.
3. **Overlay UI** (`src/overlay/`) — The floating debug panel (`DebugPanel`), component drill-down (`RenderDetail`), and visual highlight mode.

## Usage

```tsx
import {RenderProfiler, TrackRenders} from './src';

// Wrap your app
<RenderProfiler enabled={__DEV__}>
  <App />
</RenderProfiler>

// Track specific components
<TrackRenders name="MyComponent" props={{count, items}}>
  <MyComponent count={count} items={items} />
</TrackRenders>
```

## Features

### 1. Floating Debug Overlay
- Draggable, semi-transparent panel
- Shows renders/sec, top 5 by count, top 5 by duration, wasted render count
- Toggleable (show/hide via minimize button)

### 2. Per-Component Drill-Down
- Tap any component name to see:
  - **Dynamic re-render reason** — a human-readable sentence explaining why the component re-rendered, built from actual render data (e.g. "2 props changed (style, count), 1 state value changed (isOpen).")
  - Which props/state/context changed with old → new values
  - Timeline of last 20 renders with durations
  - Wasted render markers with actionable advice (e.g. "Consider wrapping with React.memo()")

### 3. Visual Highlight Mode
- Toggle via the circle button in the overlay header
- Flashes a colored border on components when they re-render
- Red = wasted render, Green = legitimate render

### 4. Zero Cost When Disabled
When `enabled={false}`, the profiler:
- Creates no engine instance
- Provides no context
- Adds no wrapping views around children
- Renders children directly via `<>{children}</>`

**Benchmark results** (from `npm test`, 200 iterations each):

| Scenario | Avg render time |
|---|---|
| Bare render (no profiler) | 1.145 ms |
| `enabled={false}` | 1.100 ms |
| **Overhead** | **< 0.1 ms** |

When disabled, `<RenderProfiler>` returns a bare `<>{children}</>` Fragment — no engine, no context provider, no overlay. The component tree is identical to rendering without the profiler at all.

### 5. Demo App
The included demo (`example/`) contains:
- A counter button
- A list of 20 items
- A deliberately bad component (`BadChild`) that receives a new `style` object on every parent render, causing wasted re-renders
- A `GoodChild` wrapped in `React.memo` for comparison

## Demo Screenshots
Below are demo screenshots showing the RenderProfiler overlay and how it surfaces re-render data in the app.

### Overlay and live render stats
![RenderProfiler overlay summary](docs/screenshots/overview.svg)

### Summary panel with render counts
![Summary panel with render counts](docs/screenshots/summary.svg)

### Component detail view for wasted renders
![Component detail view](docs/screenshots/detail.svg)

### Highlighted wasted render badge
![Wasted render highlight](docs/screenshots/highlight.svg)

These screenshots help explain how RenderProfiler:
- shows component names and render counts
- highlights wasted renders with red badges
- displays a drill-down view explaining why a component re-rendered
- keeps the overlay small and draggable inside the app

## Running Tests

```bash
npm test
```

Tests cover the core engine: diffing, aggregation, wasted render detection, window pruning, and history limits.

## What Works
- Full render tracking with prop/state diffing
- Wasted render detection via shallow reference comparison
- Draggable overlay with live stats
- Component drill-down with change details
- Visual highlight mode
- Zero-cost disabled mode

## Known Limitations
- Render duration relies on `React.Profiler` API — only available in development builds
- Context change detection is limited to what the `<TrackRenders>` wrapper can observe
- At 1000+ tracked components, the 500ms snapshot interval may need throttling
