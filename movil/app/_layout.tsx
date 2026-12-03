import { useEffect } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useNotificationNavigation } from '@/features/notifications/hooks/use-notification-navigation';
import { useAuthStore } from '@/store/auth.store';
import { resolveRedirect } from '@/utils/route-access';

// Keep the native splash until the stored session is read, so users never see the login flash.
SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.warn('[splash] Could not keep the splash screen visible', error);
});

/** Sends the user to login or to their role's tabs whenever the session or the route changes. */
function SessionRedirect() {
  const status = useAuthStore((state) => state.status);
  const role = useAuthStore((state) => state.role);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const segments = useSegments();
  // Joined so the effect re-runs on a real route change, not on every new segments array.
  const routeKey = segments.join('/');

  useNotificationNavigation(status === 'authenticated');

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (status === 'restoring') return;
    SplashScreen.hideAsync().catch((error: unknown) => {
      console.warn('[splash] Could not hide the splash screen', error);
    });
    const target = resolveRedirect({ segments: routeKey ? routeKey.split('/') : [], isAuthenticated: status === 'authenticated', role });
    if (target) router.replace(target);
  }, [status, role, routeKey]);

  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionRedirect />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/register" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="details" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
