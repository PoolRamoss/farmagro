import { Stack } from 'expo-router';

/**
 * Tab navigation of the app. Each role has its own tab bar and RoleGuard in app/(tabs)/(role)/_layout.tsx, which
 * declares `index.tsx` as its first tab and initial screen (`initialRouteName="index"`); this layout groups the five
 * role tab bars and switches between them.
 */
export default function TabsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="(admin)" />
      <Stack.Screen name="(seller)" />
      <Stack.Screen name="(warehouse)" />
      <Stack.Screen name="(courier)" />
      <Stack.Screen name="(customer)" />
    </Stack>
  );
}
