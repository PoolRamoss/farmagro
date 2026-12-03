import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StoredSession } from '@/types/auth.types';

/**
 * Every AsyncStorage key of the app. Only this module and secure-storage.ts touch device storage; the rest of the
 * app goes through the named accessors below. The values must not change: they hold the data of existing installs.
 */
const STORAGE_KEYS = {
  session: 'farmagro_session',
  expiryReminderId: 'farmagro_expiry_reminder_id',
  profilePhotoPrefix: 'farmagro_profile_photo_',
} as const;

/** JSON wrapper over AsyncStorage for non-sensitive data; credentials go through secure-storage.ts. */
const jsonStorage = {
  async get(key: string): Promise<unknown> {
    try {
      const value = await AsyncStorage.getItem(key);
      return value ? (JSON.parse(value) as unknown) : null;
    } catch (error) {
      console.warn('[storage] Discarding unreadable value', key, error);
      return null;
    }
  },

  async set(key: string, value: unknown): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  },

  async remove(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },
};

async function readStoredString(key: string): Promise<string | null> {
  const stored = await jsonStorage.get(key);
  return typeof stored === 'string' ? stored : null;
}

/** Session metadata; the token goes through secure-storage.ts and the auth store validates what is read. */
export const persistedSession = {
  read: (): Promise<unknown> => jsonStorage.get(STORAGE_KEYS.session),
  save: (session: StoredSession): Promise<void> => jsonStorage.set(STORAGE_KEYS.session, session),
  clear: (): Promise<void> => jsonStorage.remove(STORAGE_KEYS.session),
};

/** Id of the scheduled daily expiry reminder, kept so that it can be cancelled later. */
export const persistedReminderId = {
  read: (): Promise<string | null> => readStoredString(STORAGE_KEYS.expiryReminderId),
  save: (reminderId: string): Promise<void> => jsonStorage.set(STORAGE_KEYS.expiryReminderId, reminderId),
  clear: (): Promise<void> => jsonStorage.remove(STORAGE_KEYS.expiryReminderId),
};

/** Profile photo picked on this device for each person (the backend only stores URLs). */
export const persistedProfilePhoto = {
  read: (userId: string): Promise<string | null> => readStoredString(`${STORAGE_KEYS.profilePhotoPrefix}${userId}`),
  save: (userId: string, uri: string): Promise<void> =>
    jsonStorage.set(`${STORAGE_KEYS.profilePhotoPrefix}${userId}`, uri),
};
