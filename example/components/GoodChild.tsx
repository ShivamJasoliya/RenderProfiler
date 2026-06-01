import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {TrackRenders} from '../../src';
import {appColors} from '../constants/colors';
import {appStrings} from '../constants/strings';

interface GoodChildProps {
  label: string;
}

/**
 * GoodChild — properly memoized component for profiler demo.
 *
 * Wrapped with React.memo so it only re-renders when `label` actually changes.
 * This is the correct pattern to avoid wasted renders.
 */
const GoodChild = React.memo(({label}: GoodChildProps) => {
  return (
    <TrackRenders name={appStrings.tracked.goodChild} props={{label}}>
      <View style={styles.container}>
        <Text style={styles.text}>{appStrings.goodChildPrefix}{label}</Text>
      </View>
    </TrackRenders>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: appColors.goodChild.background,
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: appColors.goodChild.border,
  },
  text: {
    color: appColors.goodChild.text,
    fontSize: 12,
  },
});

export default GoodChild;
