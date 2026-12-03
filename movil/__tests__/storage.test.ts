import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StoredSession } from '@/types/auth.types';
import { persistedProfilePhoto, persistedReminderId, persistedSession } from '@/utils/storage';

const SESSION: StoredSession = { userId: 'PER001', fullName: 'Ana Torres', role: 'VEND', issuedAt: 1_700_000_000_000 };
const PHOTO = 'data:image/jpeg;base64,AAAA';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('local persistence', () => {
  it('keeps the session under the key that existing installs already use', async () => {
    await persistedSession.save(SESSION);
    expect(JSON.parse((await AsyncStorage.getItem('farmagro_session')) ?? 'null')).toEqual(SESSION);
    expect(await persistedSession.read()).toEqual(SESSION);

    await persistedSession.clear();
    expect(await AsyncStorage.getItem('farmagro_session')).toBeNull();
  });

  it('stores the reminder id and ignores a stored value that is not text', async () => {
    await persistedReminderId.save('reminder-1');
    expect(await AsyncStorage.getItem('farmagro_expiry_reminder_id')).toBe('"reminder-1"');
    expect(await persistedReminderId.read()).toBe('reminder-1');

    await AsyncStorage.setItem('farmagro_expiry_reminder_id', '42');
    expect(await persistedReminderId.read()).toBeNull();
  });

  it('keeps one profile photo per person', async () => {
    await persistedProfilePhoto.save('PER001', PHOTO);
    expect(await persistedProfilePhoto.read('PER001')).toBe(PHOTO);
    expect(await persistedProfilePhoto.read('PER002')).toBeNull();
    expect(await AsyncStorage.getItem('farmagro_profile_photo_PER001')).toBe(JSON.stringify(PHOTO));
  });
});
