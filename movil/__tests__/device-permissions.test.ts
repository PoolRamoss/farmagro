import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import {
  disableExpiryReminder,
  enableExpiryReminder,
  getScheduledReminderId,
  REMINDER_ROUTE,
} from '@/features/notifications/utils/expiry-reminder';
import { selectProfilePhoto } from '@/features/profile/utils/photo-picker';

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}));

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
}));

const picker = jest.mocked(ImagePicker);
const notifications = jest.mocked(Notifications);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('profile photo', () => {
  it('does not open the gallery when the permission is denied', async () => {
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: false } as never);

    await expect(selectProfilePhoto()).resolves.toEqual({ status: 'denied', source: 'library' });
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('returns the picked image or a cancellation', async () => {
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///photo.jpg' }] } as never);
    picker.launchImageLibraryAsync.mockResolvedValueOnce({ canceled: true, assets: null } as never);

    await expect(selectProfilePhoto()).resolves.toEqual({ status: 'selected', uri: 'file:///photo.jpg' });
    await expect(selectProfilePhoto()).resolves.toEqual({ status: 'cancelled' });
  });

  it('gives the same result for a photo taken with the camera as for a file', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchCameraAsync.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///camera.jpg' }] } as never);

    await expect(selectProfilePhoto('camera')).resolves.toEqual({ status: 'selected', uri: 'file:///camera.jpg' });
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('reports a device without camera so the screen can offer the file option', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchCameraAsync.mockRejectedValueOnce(new Error('Camera not available on this device'));

    await expect(selectProfilePhoto('camera')).resolves.toEqual({ status: 'camera-unavailable' });
  });

  it('does not open the camera when its permission is denied', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);

    await expect(selectProfilePhoto('camera')).resolves.toEqual({ status: 'denied', source: 'camera' });
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });
});

describe('expiry reminder', () => {
  it('reports a denied permission without scheduling anything', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
    notifications.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);

    await expect(enableExpiryReminder()).resolves.toBe('denied');
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    await expect(getScheduledReminderId()).resolves.toBeNull();
  });

  it('does not ask again once the user blocked notifications', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as never);

    await expect(enableExpiryReminder()).resolves.toBe('denied');
    expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('schedules one daily reminder that opens the warehouse alerts, and cancels it', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: true } as never);
    notifications.scheduleNotificationAsync.mockResolvedValue('reminder-1');

    await expect(enableExpiryReminder()).resolves.toBe('enabled');
    const request = notifications.scheduleNotificationAsync.mock.calls[0][0];
    expect(request.content.data).toEqual({ route: REMINDER_ROUTE });
    expect(request.trigger).toMatchObject({ type: 'daily', hour: 8 });
    await expect(getScheduledReminderId()).resolves.toBe('reminder-1');

    await disableExpiryReminder();
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('reminder-1');
    await expect(getScheduledReminderId()).resolves.toBeNull();
  });
});
