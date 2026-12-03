import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { persistedReminderId } from '@/utils/storage';

export const REMINDER_ROUTE = '/(warehouse)';

const ANDROID_CHANNEL_ID = 'inventory-alerts';
const REMINDER_HOUR = 8;
const REMINDER_MINUTE = 0;

export type ReminderResult = 'enabled' | 'denied' | 'unsupported';

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function getScheduledReminderId(): Promise<string | null> {
  return persistedReminderId.read();
}

/** Cancels the daily reminder, e.g. when the user turns it off or signs out. */
export async function disableExpiryReminder(): Promise<void> {
  const reminderId = await getScheduledReminderId();
  if (reminderId && Platform.OS !== 'web') await Notifications.cancelScheduledNotificationAsync(reminderId);
  await persistedReminderId.clear();
}

/**
 * Asks for notification permission at the moment the user enables the reminder (never on startup)
 * and schedules one local notification per day that opens the warehouse alerts.
 */
export async function enableExpiryReminder(): Promise<ReminderResult> {
  if (Platform.OS === 'web') return 'unsupported';
  if (!(await ensurePermission())) return 'denied';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Alertas de inventario',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  await disableExpiryReminder();
  const reminderId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Revisa el inventario',
      body: 'Hay lotes por vencer y stock bajo pendientes de revisar.',
      data: { route: REMINDER_ROUTE },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: REMINDER_HOUR,
      minute: REMINDER_MINUTE,
      channelId: ANDROID_CHANNEL_ID,
    },
  });
  await persistedReminderId.save(reminderId);
  return 'enabled';
}
