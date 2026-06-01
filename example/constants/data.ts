export interface Item {
  id: string;
  title: string;
}

const ITEM_COUNT = 20;

export const ITEMS: Item[] = Array.from({length: ITEM_COUNT}, (_, i) => ({
  id: String(i + 1),
  title: `Item #${i + 1}`,
}));

export const keyExtractor = (item: Item): string => item.id;
