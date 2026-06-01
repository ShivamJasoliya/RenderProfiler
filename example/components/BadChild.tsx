import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {appColors} from '../constants/colors';
import {appStrings} from '../constants/strings';

/**
 * BadChild — deliberately unoptimized component for profiler demo.
 *
 * NOT wrapped with React.memo, so it re-renders every time the parent
 * re-renders — even though its output never changes.
 * The profiler should flag every re-render (after mount) as wasted.
 *
 * This is the most common performance anti-pattern in production apps.
 */
const BadChild = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        {appStrings.badChildMessage}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: appColors.badChild.background,
    padding: 12,
    marginHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: appColors.badChild.border,
  },
  text: {
    color: appColors.badChild.text,
    fontSize: 12,
  },
});

export default BadChild;
