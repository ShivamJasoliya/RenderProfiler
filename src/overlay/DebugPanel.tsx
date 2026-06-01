/**
 * DebugOverlay — the floating, draggable, semi-transparent debug panel.
 * Shows live profiling data: renders/sec, top components, wasted renders.
 * Tapping a component name opens a drill-down view.
 */
import React, {useState, useRef, useEffect, useCallback, useContext} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import {RenderProfilerContext} from '../context/RenderProfilerContext';
import {colors} from '../constants/colors';
import {strings} from '../constants/strings';
import {dimensions} from '../constants/dimensions';
import type {RenderSnapshot} from '../types';
import {RenderDetail} from './RenderDetail';

const {panelWidth, collapsedSize, initialX, initialY, maxHeightRatio, zIndex} =
  dimensions.overlay;

export const DebugPanel = () => {
  const ctx = useContext(RenderProfilerContext);
  const [visible, setVisible] = useState(true);
  const [snapshot, setSnapshot] = useState<RenderSnapshot | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const pan = useRef(new Animated.ValueXY({x: initialX, y: initialY})).current;

  // Track pan position in a ref — cleaned up on unmount
  const panRef = useRef<{x: number; y: number}>({x: initialX, y: initialY});
  useEffect(() => {
    const id = pan.addListener(val => {
      panRef.current = val;
    });
    return () => pan.removeListener(id);
  }, [pan]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 5 || Math.abs(gs.dy) > 5,
      onPanResponderGrant: () => {
        pan.setOffset({
          x: panRef.current.x,
          y: panRef.current.y,
        });
        pan.setValue({x: 0, y: 0});
      },
      onPanResponderMove: Animated.event(
        [null, {dx: pan.x, dy: pan.y}],
        {useNativeDriver: false},
      ),
      onPanResponderRelease: () => {
        pan.flattenOffset();
      },
    }),
  ).current;

  useEffect(() => {
    if (!ctx || !ctx.enabled) {
      return;
    }
    const interval = setInterval(() => {
      setSnapshot(ctx.engine.getSnapshot());
    }, dimensions.timing.snapshotPollMs);
    return () => clearInterval(interval);
  }, [ctx]);

  const toggleHighlight = useCallback(() => {
    ctx?.setHighlightEnabled(prev => !prev);
  }, [ctx]);

  const clearSelectedComponent = useCallback(() => {
    setSelectedComponent(null);
  }, []);

  if (!ctx || !ctx.enabled) {
    return null;
  }

  if (!visible) {
    return (
      <Animated.View
        style={[
          styles.collapsed,
          {transform: pan.getTranslateTransform()},
        ]}
        {...panResponder.panHandlers}>
        <TouchableOpacity
          onPress={() => setVisible(true)}
          style={styles.collapsedBtn}>
          <Text style={styles.collapsedText}>
            {strings.overlay.showButton}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {transform: pan.getTranslateTransform()},
      ]}>
      {/* Drag handle */}
      <View {...panResponder.panHandlers} style={styles.dragHandle}>
        <Text style={styles.dragText}>{strings.overlay.title}</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={() => setShowHelp(h => !h)} style={styles.headerBtn}>
            <Text style={styles.headerBtnText}>
              {strings.overlay.helpBtn}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleHighlight} style={styles.headerBtn}>
            <Text
              style={[
                styles.headerBtnText,
                ctx.highlightEnabled && styles.headerBtnActive,
              ]}>
              {ctx.highlightEnabled
                ? strings.overlay.highlightOn
                : strings.overlay.highlightOff}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setVisible(false)}
            style={styles.headerBtn}>
            <Text style={styles.headerBtnText}>
              {strings.overlay.minimize}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {showHelp ? (
        <ScrollView style={styles.content}>
          <Text style={styles.helpTitle}>{strings.help.title}</Text>
          <Text style={styles.helpBody}>{strings.help.whatIs}</Text>

          <Text style={styles.helpSection}>{strings.help.sectionsTitle}</Text>
          <Text style={styles.helpBody}>{strings.help.sections}</Text>

          <Text style={styles.helpSection}>{strings.help.interactionTitle}</Text>
          <Text style={styles.helpBody}>{strings.help.interaction}</Text>

          <Text style={styles.helpSection}>{strings.help.colorsTitle}</Text>
          <Text style={styles.helpColorRed}>{strings.help.colorRed}</Text>
          <Text style={styles.helpColorGreen}>{strings.help.colorGreen}</Text>
          <Text style={styles.helpColorYellow}>{strings.help.colorYellow}</Text>
          <Text style={styles.helpColorBlue}>{strings.help.colorBlue}</Text>

          <Text style={styles.helpSection}>{strings.help.badgeTitle}</Text>
          <Text style={styles.helpBody}>{strings.help.badge}</Text>

          <Text style={styles.helpSection}>{strings.help.detailTitle}</Text>
          <Text style={styles.helpBody}>{strings.help.detail}</Text>
        </ScrollView>
      ) : selectedComponent ? (
        <RenderDetail
          componentName={selectedComponent}
          renders={ctx.engine.getComponentRenders(selectedComponent)}
          onClose={clearSelectedComponent}
        />
      ) : (
        <ScrollView style={styles.content}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>
              {strings.overlay.rendersPerSec}
            </Text>
            <Text style={styles.statValue}>
              {snapshot?.rendersPerSecond ?? 0}
            </Text>
          </View>

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>
              {strings.overlay.wastedRenders}
            </Text>
            <Text style={[styles.statValue, styles.wastedValue]}>
              {snapshot?.totalWastedRenders ?? 0}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>
            {strings.overlay.topByCount}
          </Text>
          {snapshot?.topByCount.map(stat => (
            <TouchableOpacity
              key={stat.componentName}
              style={styles.componentRow}
              onPress={() => setSelectedComponent(stat.componentName)}>
              <Text style={styles.componentName} numberOfLines={1}>
                {stat.componentName}
              </Text>
              <Text style={styles.componentCount}>{stat.renderCount}</Text>
              {stat.wastedCount > 0 && (
                <Text style={styles.wastedBadge}>
                  {stat.wastedCount}{strings.overlay.wastedSuffix}
                </Text>
              )}
            </TouchableOpacity>
          ))}

          <Text style={styles.sectionTitle}>
            {strings.overlay.topByRPS}
          </Text>
          {snapshot?.topByRendersPerSecond.map(stat => (
            <TouchableOpacity
              key={stat.componentName}
              style={styles.componentRow}
              onPress={() => setSelectedComponent(stat.componentName)}>
              <Text style={styles.componentName} numberOfLines={1}>
                {stat.componentName}
              </Text>
              <Text style={styles.componentCount}>
                {stat.rendersPerSecond}/s
              </Text>
              {stat.wastedCount > 0 && (
                <Text style={styles.wastedBadge}>
                  {stat.wastedCount}{strings.overlay.wastedSuffix}
                </Text>
              )}
            </TouchableOpacity>
          ))}

          <Text style={styles.sectionTitle}>
            {strings.overlay.topByDuration}
          </Text>
          {snapshot?.topByDuration.map(stat => (
            <TouchableOpacity
              key={stat.componentName}
              style={styles.componentRow}
              onPress={() => setSelectedComponent(stat.componentName)}>
              <Text style={styles.componentName} numberOfLines={1}>
                {stat.componentName}
              </Text>
              <Text style={styles.componentDuration}>
                {stat.totalDuration.toFixed(1)}{strings.detail.durationUnit}
              </Text>
              {stat.wastedCount > 0 && (
                <Text style={styles.wastedBadge}>
                  {stat.wastedCount}{strings.overlay.wastedSuffix}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: panelWidth,
    maxHeight: Dimensions.get('window').height * maxHeightRatio,
    backgroundColor: colors.overlay.background,
    borderRadius: dimensions.overlay.borderRadius,
    borderWidth: 1,
    borderColor: colors.overlay.border,
    zIndex,
    elevation: zIndex,
    overflow: 'hidden',
  },
  collapsed: {
    position: 'absolute',
    zIndex,
    elevation: zIndex,
  },
  collapsedBtn: {
    width: collapsedSize,
    height: collapsedSize,
    borderRadius: collapsedSize / 2,
    backgroundColor: colors.overlay.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.overlay.borderCollapsed,
  },
  collapsedText: {
    fontSize: 20,
  },
  dragHandle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: colors.overlay.dragHandle,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.overlay.borderSubtle,
  },
  dragText: {
    color: colors.text.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  headerBtn: {
    padding: 2,
  },
  headerBtnText: {
    color: colors.text.muted,
    fontSize: 14,
  },
  headerBtnActive: {
    color: colors.accent,
  },
  content: {
    padding: 8,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  statLabel: {
    color: colors.text.muted,
    fontSize: 11,
  },
  statValue: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: 'bold',
  },
  wastedValue: {
    color: colors.wasted.text,
  },
  sectionTitle: {
    color: colors.text.dimmed,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 10,
    marginBottom: 4,
  },
  componentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.overlay.rowBorder,
    gap: 6,
  },
  componentName: {
    color: colors.text.secondary,
    fontSize: 11,
    flex: 1,
  },
  componentCount: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: 'bold',
  },
  componentDuration: {
    color: colors.change,
    fontSize: 11,
    fontWeight: 'bold',
  },
  wastedBadge: {
    color: colors.wasted.text,
    fontSize: 9,
    fontWeight: 'bold',
    backgroundColor: colors.wasted.badgeBg,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    overflow: 'hidden',
  },
  // ── Help view ──
  helpTitle: {
    color: colors.text.primary,
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  helpSection: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 3,
  },
  helpBody: {
    color: colors.text.muted,
    fontSize: 10,
    lineHeight: 16,
  },
  helpColorRed: {
    color: colors.highlight.wasted,
    fontSize: 10,
    marginTop: 2,
  },
  helpColorGreen: {
    color: colors.highlight.legitimate,
    fontSize: 10,
    marginTop: 2,
  },
  helpColorYellow: {
    color: colors.change,
    fontSize: 10,
    marginTop: 2,
  },
  helpColorBlue: {
    color: colors.accent,
    fontSize: 10,
    marginTop: 2,
  },
});
