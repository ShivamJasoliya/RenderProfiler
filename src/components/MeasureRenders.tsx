/**
 * MeasureRenders — wraps a component to track its renders via React.Profiler.
 * This is the HOC that users wrap around components to measure them.
 */
import React, {useRef, useContext, useCallback} from 'react';
import {View, ViewStyle} from 'react-native';
import {RenderProfilerContext} from '../context/RenderProfilerContext';
import {findChanges, isWastedRender} from '../engine/changeDetector';
import type {RenderEvent} from '../types';

interface MeasureRendersProps {
  name: string;
  children: React.ReactNode;
  style?: ViewStyle;
}

export const MeasureRenders = ({name, children, style}: MeasureRendersProps) => {
  const ctx = useContext(RenderProfilerContext);
  const prevChildPropsRef = useRef<Record<string, unknown> | null>(null);

  const handleRender = useCallback(
    (
      _id: string,
      _phase: 'mount' | 'update' | 'nested-update',
      actualDuration: number,
    ) => {
      if (!ctx || !ctx.enabled) {
        return;
      }
      // Update the last recorded event's duration
      const renders = ctx.engine.getComponentRenders(name);
      if (renders.length > 0) {
        renders[renders.length - 1].duration = actualDuration;
      }
    },
    [ctx, name],
  );

  if (!ctx || !ctx.enabled) {
    return <View style={style}>{children}</View>;
  }

  return (
    <React.Profiler id={name} onRender={handleRender}>
      <MeasureRendersInner name={name} style={style}>
        {children}
      </MeasureRendersInner>
    </React.Profiler>
  );
}

/** Inner component that does the actual tracking */
const MeasureRendersInner = ({
  name,
  children,
  style,
}: MeasureRendersProps) => {
  const ctx = useContext(RenderProfilerContext);
  const prevPropsRef = useRef<Record<string, unknown> | null>(null);

  if (ctx && ctx.enabled) {
    // Extract child props for diffing (first child only)
    const child = React.Children.only(children) as React.ReactElement;
    const childProps = child?.props as Record<string, unknown> | undefined;
    const prevProps = prevPropsRef.current;

    const changedProps = findChanges(prevProps, childProps ?? null);
    const wasted =
      prevProps !== null &&
      isWastedRender(prevProps, childProps ?? null, null, null);

    const event: RenderEvent = {
      componentName: name,
      timestamp: Date.now(),
      duration: 0, // filled by Profiler onRender
      wasted,
      changedProps,
      changedState: [],
      changedContext: [],
    };

    ctx.engine.recordRender(event);
    ctx.notifyRender(name, wasted, 0);

    // Store the reference directly — do NOT spread.
    // Spreading creates a new object, breaking reference equality checks
    // in isWastedRender and causing false positives for wasted detection.
    prevPropsRef.current = childProps ?? null;
  }

  return <View style={style}>{children}</View>;
}
