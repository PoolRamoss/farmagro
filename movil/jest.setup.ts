// Native modules are not available under Jest, so storage is replaced by in-memory fakes.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
    WHEN_UNLOCKED: 'WhenUnlocked',
    setItemAsync: jest.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    getItemAsync: jest.fn(async (key: string) => values.get(key) ?? null),
    deleteItemAsync: jest.fn(async (key: string) => {
      values.delete(key);
    }),
  };
});

// Icon fonts load asynchronously; under Jest an icon is a plain element that keeps its `name`, so render tests can
// find it without waiting for the font.
jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual('react');
  const Ionicons = (props: { name: string }) => createElement('Ionicons', props);
  Ionicons.glyphMap = {};
  return { Ionicons };
});
