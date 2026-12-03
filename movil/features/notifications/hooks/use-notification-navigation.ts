import { useEffect } from 'react';
import { router, type Href } from 'expo-router';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// Show reminders as a banner even when the app is in the foreground.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

const INTERNAL_ROUTE_PREFIX = '/(';

function readRoute(response: Notifications.NotificationResponse | null): Href | null {
  const route = response?.notification.request.content.data?.route;
  return typeof route === 'string' && route.startsWith(INTERNAL_ROUTE_PREFIX) ? (route as Href) : null;
}

/**
 * Opens the screen a notification points to, both when it is tapped while the app runs and when it
 * launched the app. The listener is removed on unmount so taps are not handled twice.
 */
export function useNotificationNavigation(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return undefined;
    let active = true;
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        const route = readRoute(response);
        if (active && route) router.push(route);
      })
      .catch((error: unknown) => console.warn('[notifications] Could not read the launch notification', error));
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const route = readRoute(response);
      if (route) router.push(route);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [enabled]);
}
