/**
 * TrackRenders — a lightweight wrapper that instruments any component.
 *
 * Usage:
 *   <TrackRenders name="MyComponent" props={{count, items}}>
 *     <MyComponent count={count} items={items} />
 *   </TrackRenders>
 *
 * Debug badge shows: component name, render count (×N), wasted indicator,
 * and the reason for the last re-render.
 */
import React, {useContext, useRef, useEffect} from 'react';
import {View, Text, StyleSheet, ViewStyle, Animated} from 'react-native';
import {RenderProfilerContext} from '../context/RenderProfilerContext';
import {findChanges, isWastedRender} from '../engine/changeDetector';
import {colors} from '../constants/colors';
import {dimensions} from '../constants/dimensions';
import type {RenderEvent, PropChange} from '../types';

interface TrackRendersProps {
  name: string;
  props: Record<string, unknown>;
  state?: Record<string, unknown>;
  children: React.ReactNode;
  style?: ViewStyle;
  /** Hide the debug badge even when profiler is enabled */
  hideBadge?: boolean;
}

export const TrackRenders = ({name, props, state, children, style, hideBadge}: TrackRendersProps) => {
  const ctx = useContext(RenderProfilerContext);
  const prevPropsRef = useRef<Record<string, unknown> | null>(null);
  const prevStateRef = useRef<Record<string, unknown> | null>(null);
  const renderCountRef = useRef(0);

  // Animated border — driven entirely via Animated API, no state re-renders
  const borderOpacity = useRef(new Animated.Value(0)).current;
  const borderColorRef = useRef<string>(colors.highlight.legitimate);

  // Guard: only track when the parent actually re-renders us (new props/state
  // reference). Self-triggered re-renders (e.g. borderColor highlight flash)
  // reuse the same reference, so we skip tracking for those.
  const lastPropsIdentity = useRef<Record<string, unknown> | undefined>(undefined);
  const lastStateIdentity = useRef<Record<string, unknown> | undefined>(undefined);
  const isParentRender =
    lastPropsIdentity.current !== props || lastStateIdentity.current !== state;
  lastPropsIdentity.current = props;
  lastStateIdentity.current = state;

  // Badge data stored in a ref — updated during render, avoids the
  // setState → re-render → increment → setState infinite loop.
  const badgeRef = useRef({count: 0, reason: null as string | null, wasted: false});

  if (ctx && ctx.enabled && isParentRender) {
    const prevProps = prevPropsRef.current;
    const prevState = prevStateRef.current;

    const changedProps = findChanges(prevProps, props);
    const changedState = findChanges(prevState, state ?? null);
    const wasted =
      prevProps !== null &&
      isWastedRender(prevProps, props, prevState, state ?? null);

    const event: RenderEvent = {
      componentName: name,
      timestamp: Date.now(),
      duration: 0,
      wasted,
      changedProps,
      changedState,
      changedContext: [],
    };

    ctx.engine.recordRender(event);
    ctx.notifyRender(name, wasted, 0);

    renderCountRef.current += 1;
    badgeRef.current = {
      count: renderCountRef.current,
      reason: buildReasonString(changedProps, changedState, wasted, prevProps === null),
      wasted,
    };

    prevPropsRef.current = {...props};
    prevStateRef.current = state ? {...state} : null;
  }

  // Visual highlight mode — uses Animated opacity to avoid re-renders
  useEffect(() => {
    if (!ctx || !ctx.highlightEnabled) {
      borderOpacity.setValue(0);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsub = ctx.subscribeHighlight(name, (wasted, _duration) => {
      if (timer) {
        clearTimeout(timer);
      }
      borderColorRef.current = wasted ? colors.highlight.wasted : colors.highlight.legitimate;
      borderOpacity.setValue(1);
      timer = setTimeout(() => borderOpacity.setValue(0), dimensions.timing.highlightFlashMs);
    });
    return () => {
      unsub();
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [ctx, name, borderOpacity]);

  // Derive animated border style — no state involved
  const animatedBorderStyle = {
    borderWidth: borderOpacity.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 2],
    }),
    borderColor: borderColorRef.current,
    borderRadius: 2,
  };

  const {count, reason, wasted} = badgeRef.current;
  const showBadge = ctx?.enabled && !hideBadge && count > 0;

  return (
    <Animated.View style={[style, animatedBorderStyle]}>
      {showBadge && (
        <View style={[badgeStyles.container, wasted && badgeStyles.containerWasted]}>
          <Text style={badgeStyles.name}>{name}</Text>
          <View style={[badgeStyles.countBadge, wasted && badgeStyles.countBadgeWasted]}>
            <Text style={badgeStyles.countText}>×{count}</Text>
          </View>
          {wasted && <Text style={badgeStyles.wastedDot}>●</Text>}
          {reason && (
            <Text style={badgeStyles.reason} numberOfLines={1}>
              {reason}
            </Text>
          )}
        </View>
      )}
      {children}
    </Animated.View>
  );
}

function buildReasonString(
  changedProps: PropChange[],
  changedState: PropChange[],
  wasted: boolean,
  isMount: boolean,
): string {
  if (isMount) {
    return 'mount';
  }
  if (wasted) {
    return 'wasted — no changes';
  }
  const parts: string[] = [];
  if (changedProps.length > 0) {
    parts.push(changedProps.map(c => c.key).join(', '));
  }
  if (changedState.length > 0) {
    parts.push('state: ' + changedState.map(c => c.key).join(', '));
  }
  return parts.join(' | ') || 'unknown';
}

const badgeStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 60, 90, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 2,
    gap: 6,
  },
  containerWasted: {
    backgroundColor: 'rgba(90, 30, 30, 0.85)',
  },
  name: {
    color: '#8ECFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  countBadge: {
    backgroundColor: 'rgba(79, 195, 247, 0.3)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
  },
  countBadgeWasted: {
    backgroundColor: 'rgba(255, 68, 68, 0.3)',
  },
  countText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: 'bold',
  },
  wastedDot: {
    color: '#FF4444',
    fontSize: 8,
  },
  reason: {
    color: '#FFD700',
    fontSize: 9,
    flex: 1,
  },
});
