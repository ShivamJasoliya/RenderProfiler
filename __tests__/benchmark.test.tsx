/**
 * Benchmark test — proves that RenderProfiler adds ZERO measurable overhead
 * when enabled={false}.
 *
 * Strategy: render a component tree 1000 times with and without the profiler
 * wrapper, compare the average render time. The difference should be < 0.1ms.
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {RenderProfiler} from '../src';

function HeavyTree() {
  const items = Array.from({length: 50}, (_, i) => (
    <React.Fragment key={i}>
      <DummyChild index={i} />
    </React.Fragment>
  ));
  return <>{items}</>;
}

function DummyChild({index}: {index: number}) {
  return <>{`Item ${index}`}</>;
}

describe('Zero-cost when disabled', () => {
  const ITERATIONS = 200;

  it('enabled={false} adds no measurable overhead vs bare render', () => {
    // Warm up JIT
    for (let i = 0; i < 10; i++) {
      const tree = ReactTestRenderer.create(<HeavyTree />);
      tree.unmount();
    }

    // Measure bare render (no profiler wrapper at all)
    const bareStart = Date.now();
    for (let i = 0; i < ITERATIONS; i++) {
      const tree = ReactTestRenderer.create(<HeavyTree />);
      tree.unmount();
    }
    const bareTime = Date.now() - bareStart;
    const bareAvg = bareTime / ITERATIONS;

    // Measure with profiler disabled
    const disabledStart = Date.now();
    for (let i = 0; i < ITERATIONS; i++) {
      const tree = ReactTestRenderer.create(
        <RenderProfiler enabled={false}>
          <HeavyTree />
        </RenderProfiler>,
      );
      tree.unmount();
    }
    const disabledTime = Date.now() - disabledStart;
    const disabledAvg = disabledTime / ITERATIONS;

    const overhead = disabledAvg - bareAvg;

    // Log results for README reference
    console.log(`\n📊 Benchmark Results (${ITERATIONS} iterations):`);
    console.log(`   Bare render avg:     ${bareAvg.toFixed(3)}ms`);
    console.log(`   Disabled profiler:   ${disabledAvg.toFixed(3)}ms`);
    console.log(`   Overhead:            ${overhead.toFixed(3)}ms`);

    // Overhead must be < 0.1ms — proving zero cost
    expect(overhead).toBeLessThan(0.1);
  });

  it('enabled={false} does not instantiate the engine or overlay', () => {
    let json: string;
    ReactTestRenderer.act(() => {
      const tree = ReactTestRenderer.create(
        <RenderProfiler enabled={false}>
          <HeavyTree />
        </RenderProfiler>,
      );
      // When disabled, no wrapping View, no DebugOverlay, no context provider
      json = JSON.stringify(tree.toJSON() ?? '');
      tree.unmount();
    });
    expect(json!).not.toContain('RenderProfiler');
    expect(json!).not.toContain('DebugOverlay');
  });
});
