import React, {useState, useCallback} from 'react';
import {View, Text, FlatList, TouchableOpacity, StyleSheet, ScrollView} from 'react-native';
import {TrackRenders} from '../../src';
import BadChild from '../components/BadChild';
import GoodChild from '../components/GoodChild';
import ListItem from '../components/ListItem';
import {ITEMS, keyExtractor} from '../constants/data';
import {appColors} from '../constants/colors';
import {appStrings} from '../constants/strings';
import type {Item} from '../constants/data';

const DemoScreen = () => {
  const [count, setCount] = useState(0);

  const increment = useCallback(() => setCount(c => c + 1), []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}>
      <Text style={styles.heading}>{appStrings.heading}</Text>

      <TrackRenders name={appStrings.tracked.counter} props={{count}}>
        <View style={styles.counterSection}>
          <TouchableOpacity onPress={increment} style={styles.button}>
            <Text style={styles.buttonText}>
              {appStrings.counterPrefix}{count}
            </Text>
          </TouchableOpacity>
        </View>
      </TrackRenders>

      <TrackRenders name={appStrings.tracked.badChild} props={{}}>
        <BadChild />
      </TrackRenders>

      <GoodChild label={appStrings.goodChildLabel} />

      <ItemListSection />
    </ScrollView>
  );
};

const ItemListSection = React.memo(function ItemListSection() {
  const renderItem = useCallback(
    ({item}: {item: Item}) => <ListItem item={item} />,
    [],
  );

  return (
    <TrackRenders name={appStrings.tracked.itemList} props={{}}>
      <FlatList
        data={ITEMS}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        scrollEnabled={false}
        style={styles.list}
      />
    </TrackRenders>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
  },
  contentContainer: {
    paddingTop: 60,
    paddingBottom: 40,
  },
  heading: {
    color: appColors.text.primary,
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 16,
  },
  counterSection: {
    alignItems: 'center',
    marginVertical: 12,
  },
  button: {
    backgroundColor: appColors.accent,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 8,
  },
  buttonText: {
    color: appColors.background,
    fontSize: 16,
    fontWeight: 'bold',
  },
  list: {
    marginTop: 12,
    paddingHorizontal: 16,
  },
});

export default DemoScreen;
