/**
 * RenderProfiler — the top-level wrapper component.
 *
 * Usage:
 *   <RenderProfiler enabled={__DEV__}>
 *     <App />
 *   </RenderProfiler>
 *
 * When enabled={false}, this renders children directly with ZERO overhead.
 */
import React, {useMemo, useRef, useCallback, useState} from 'react';
import {View, StyleSheet} from 'react-native';
import {RenderEngine} from '../engine';
import {RenderProfilerContext, RenderProfilerContextValue} from '../context/RenderProfilerContext';
import {DebugPanel} from '../overlay';

interface RenderProfilerProps {
  enabled: boolean;
  children: React.ReactNode;
}

type HighlightCallback = (wasted: boolean, duration: number) => void;

export const RenderProfiler = ({enabled, children}: RenderProfilerProps) => {
  // Zero cost when disabled: no engine, no context, no overlay
  if (!enabled) {
    return <>{children}</>;
  }

  return <RenderProfilerEnabled>{children}</RenderProfilerEnabled>;
};

/** Inner component that only mounts when enabled=true */
const RenderProfilerEnabled = ({children}: {children: React.ReactNode}) => {
  const engineRef = useRef<RenderEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new RenderEngine();
  }
  const engine = engineRef.current;

  const [highlightEnabled, setHighlightEnabled] = useState(false);

  // Highlight subscriptions — stored in a ref to avoid re-renders
  const highlightSubs = useRef<Map<string, Set<HighlightCallback>>>(new Map());

  const subscribeHighlight = useCallback(
    (componentName: string, cb: HighlightCallback) => {
      const subs = highlightSubs.current;
      if (!subs.has(componentName)) {
        subs.set(componentName, new Set());
      }
      subs.get(componentName)!.add(cb);
      return () => {
        subs.get(componentName)?.delete(cb);
      };
    },
    [],
  );

  const notifyRender = useCallback(
    (componentName: string, wasted: boolean, duration: number) => {
      const callbacks = highlightSubs.current.get(componentName);
      if (callbacks) {
        for (const cb of callbacks) {
          cb(wasted, duration);
        }
      }
    },
    [],
  );

  const contextValue = useMemo<RenderProfilerContextValue>(
    () => ({
      engine,
      enabled: true,
      highlightEnabled,
      setHighlightEnabled,
      subscribeHighlight,
      notifyRender,
    }),
    [engine, highlightEnabled, subscribeHighlight, notifyRender],
  );

  return (
    <RenderProfilerContext.Provider value={contextValue}>
      <View style={styles.container}>
        {children}
        <DebugPanel />
      </View>
    </RenderProfilerContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
