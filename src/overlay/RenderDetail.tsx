/**
 * RenderDetail — drill-down view for a specific component.
 * Shows why the most recent render happened, timeline of last 20 renders,
 * and wasted render markers.
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {colors} from '../constants/colors';
import {strings} from '../constants/strings';
import {dimensions} from '../constants/dimensions';
import type {RenderEvent} from '../types';

interface RenderDetailProps {
  componentName: string;
  renders: RenderEvent[];
  onClose: () => void;
}

function formatValue(value: unknown): string {
  if (value === undefined) {
    return strings.format.undefined;
  }
  if (value === null) {
    return strings.format.null;
  }
  if (typeof value === 'function') {
    return strings.format.function;
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value).slice(0, dimensions.detail.maxStringifyLength);
    } catch {
      return strings.format.object;
    }
  }
  return String(value);
}

function getReRenderReason(render: RenderEvent): string {
  const propKeys = render.changedProps.map(c => c.key);
  const stateKeys = render.changedState.map(c => c.key);
  const ctxKeys = render.changedContext.map(c => c.key);
  const total = propKeys.length + stateKeys.length + ctxKeys.length;

  if (total === 0) {
    if (render.wasted) {
      return 'No props, state, or context changed — this is a wasted render. Consider wrapping with React.memo().';
    }
    return 'Parent component re-rendered and this component is not memoized.';
  }

  const parts: string[] = [];

  if (propKeys.length > 0) {
    const s = propKeys.length === 1 ? '' : 's';
    parts.push(`${propKeys.length} prop${s} changed (${propKeys.join(', ')})`);
  }
  if (stateKeys.length > 0) {
    const s = stateKeys.length === 1 ? '' : 's';
    parts.push(`${stateKeys.length} state value${s} changed (${stateKeys.join(', ')})`);
  }
  if (ctxKeys.length > 0) {
    const s = ctxKeys.length === 1 ? '' : 's';
    parts.push(`${ctxKeys.length} context value${s} changed (${ctxKeys.join(', ')})`);
  }

  return parts.join(', ') + '.';
}

export const RenderDetail = ({
  componentName,
  renders,
  onClose,
}: RenderDetailProps) => {
  const lastRender = renders.length > 0 ? renders[renders.length - 1] : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{componentName}</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>{strings.detail.close}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>
        {strings.detail.whyRerendered}
      </Text>
      {lastRender ? (
        <View style={styles.reasonBox}>
          <Text style={styles.reasonText}>
            {getReRenderReason(lastRender)}
          </Text>
        </View>
      ) : (
        <Text style={styles.noData}>{strings.detail.reasonUnknown}</Text>
      )}

      <Text style={styles.sectionTitle}>
        {strings.detail.lastRenderCause}
      </Text>
      {lastRender ? (
        <View style={styles.section}>
          {lastRender.changedProps.length > 0 && (
            <View>
              <Text style={styles.label}>
                {strings.detail.propsChanged}
              </Text>
              {lastRender.changedProps.map(change => (
                <Text key={change.key} style={styles.changeText}>
                  {change.key}: {formatValue(change.oldValue)} → {formatValue(change.newValue)}
                </Text>
              ))}
            </View>
          )}
          {lastRender.changedState.length > 0 && (
            <View>
              <Text style={styles.label}>
                {strings.detail.stateChanged}
              </Text>
              {lastRender.changedState.map(change => (
                <Text key={change.key} style={styles.changeText}>
                  {change.key}: {formatValue(change.oldValue)} → {formatValue(change.newValue)}
                </Text>
              ))}
            </View>
          )}
          {lastRender.changedContext.length > 0 && (
            <View>
              <Text style={styles.label}>
                {strings.detail.contextChanged}
              </Text>
              {lastRender.changedContext.map(change => (
                <Text key={change.key} style={styles.changeText}>
                  {change.key}: {formatValue(change.oldValue)} → {formatValue(change.newValue)}
                </Text>
              ))}
            </View>
          )}
          {lastRender.changedProps.length === 0 &&
            lastRender.changedState.length === 0 &&
            lastRender.changedContext.length === 0 && (
              <Text style={styles.wastedLabel}>
                {strings.detail.wastedMessage}
              </Text>
            )}
        </View>
      ) : (
        <Text style={styles.noData}>{strings.detail.noData}</Text>
      )}

      <Text style={styles.sectionTitle}>
        {strings.detail.timelinePrefix}{renders.length})
      </Text>
      <ScrollView style={styles.timeline}>
        {renders.map((render, idx) => (
          <View
            key={`${render.timestamp}-${idx}`}
            style={[
              styles.timelineItem,
              render.wasted && styles.timelineItemWasted,
            ]}>
            <Text style={styles.timelineIdx}>#{idx + 1}</Text>
            <Text style={styles.timelineDuration}>
              {render.duration.toFixed(1)}{strings.detail.durationUnit}
            </Text>
            {render.wasted && (
              <Text style={styles.wastedBadge}>
                {strings.detail.wastedBadge}
              </Text>
            )}
            <Text style={styles.timelineTime}>
              {new Date(render.timestamp).toLocaleTimeString()}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    color: colors.text.primary,
    fontSize: 14,
    fontWeight: 'bold',
    flex: 1,
  },
  closeBtn: {
    padding: 4,
  },
  closeBtnText: {
    color: colors.text.primary,
    fontSize: 16,
  },
  sectionTitle: {
    color: colors.text.muted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  section: {
    marginBottom: 4,
  },
  label: {
    color: colors.text.label,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  changeText: {
    color: colors.change,
    fontSize: 10,
    marginLeft: 8,
    marginTop: 1,
  },
  wastedLabel: {
    color: colors.wasted.text,
    fontSize: 11,
    fontWeight: '600',
  },
  noData: {
    color: colors.text.dimmed,
    fontSize: 11,
  },
  reasonBox: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 4,
    marginBottom: 4,
  },
  reasonText: {
    color: colors.text.primary,
    fontSize: 12,
    lineHeight: 18,
  },
  timeline: {
    maxHeight: dimensions.detail.maxTimelineHeight,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.overlay.timelineBorder,
    gap: 6,
  },
  timelineItemWasted: {
    backgroundColor: colors.wasted.timelineBg,
  },
  timelineIdx: {
    color: colors.text.timelineIndex,
    fontSize: 10,
    width: 24,
  },
  timelineDuration: {
    color: colors.accent,
    fontSize: 10,
    width: 50,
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
  timelineTime: {
    color: colors.text.dimmed,
    fontSize: 9,
    flex: 1,
    textAlign: 'right',
  },
});
