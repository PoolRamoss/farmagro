import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { secureStorage } from '@/utils/secure-storage';

const TOKEN_KEY = 'farmagro_token';
const runtime = globalThis as { __DEV__?: boolean };

describe('web session token', () => {
  const originalOS = Platform.OS;
  const originalDev = runtime.__DEV__;

  beforeEach(async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    await AsyncStorage.clear();
  });

  afterEach(async () => {
    await secureStorage.deleteToken();
    runtime.__DEV__ = originalDev;
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  it.each([
    ['production', false],
    ['development', true],
  ])('keeps the token only in memory in %s builds', async (_build, isDev) => {
    runtime.__DEV__ = isDev;
    await secureStorage.saveToken('token-123');
    expect(await AsyncStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(await secureStorage.getToken()).toBe('token-123');

    await secureStorage.deleteToken();
    expect(await secureStorage.getToken()).toBeNull();
  });

  it('ignores a token that an earlier build left in AsyncStorage and removes it on sign-out', async () => {
    await AsyncStorage.setItem(TOKEN_KEY, 'old-token');
    expect(await secureStorage.getToken()).toBeNull();

    await secureStorage.deleteToken();
    expect(await AsyncStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
