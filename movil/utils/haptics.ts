import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Short vibration confirming a completed operation; devices without a vibration motor just skip it. */
export function notifySuccess(): void {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch((error: unknown) => {
    console.warn('[haptics] Feedback unavailable on this device', error);
  });
}
