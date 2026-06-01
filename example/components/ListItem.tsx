import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {appColors} from '../constants/colors';
import type {Item} from '../constants/data';

interface ListItemProps {
  item: Item;
}

/**
 * ListItem — memoized list row for the FlatList demo.
 *
 * React.memo prevents re-renders when the parent list re-renders
 * but the individual item data hasn't changed.
 */
const ListItem = React.memo(function ListItem({item}: ListItemProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{item.title}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: appColors.listItem.background,
    padding: 14,
    marginBottom: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: appColors.listItem.border,
  },
  text: {
    color: appColors.text.secondary,
    fontSize: 14,
  },
});

export default ListItem;
