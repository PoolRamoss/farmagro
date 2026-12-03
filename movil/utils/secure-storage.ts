import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const TOKEN_KEY = 'farmagro_token';

/**
 * Browsers have no secure store, and anything in web storage can be read by any script on the page, so on web the
 * token lives only in memory in every build (development included): reloading the page asks to sign in again.
 */
let webMemoryToken: string | null = null;

/** Uses Keychain/Keystore on native and memory on web. */
export const secureStorage = {
  async saveToken(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      webMemoryToken = token;
      return;
    }
    await SecureStore.setItemAsync(TOKEN_KEY, token, { keychainAccessible: SecureStore.WHEN_UNLOCKED });
  },

  async getToken(): Promise<string | null> {
    if (Platform.OS === 'web') return webMemoryToken;
    try {
      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch (error) {
      console.warn('[secure-storage] Token could not be read', error);
      return null;
    }
  },

  async deleteToken(): Promise<void> {
    if (Platform.OS === 'web') {
      webMemoryToken = null;
      // Earlier development builds persisted the web token in AsyncStorage; signing out removes that copy too.
      await AsyncStorage.removeItem(TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};
