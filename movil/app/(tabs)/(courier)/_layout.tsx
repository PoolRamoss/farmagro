import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { tabScreenOptions } from '@/constants/navigation';
import { RoleGuard } from '@/features/auth/components/role-guard';

const COURIER_ROLES = ['DELIV'] as const;

export default function CourierLayout() {
  return (
    <RoleGuard allowedRoles={COURIER_ROLES}>
      <Tabs initialRouteName="index" screenOptions={tabScreenOptions(COLORS.courier)}>
        <Tabs.Screen
          name="index"
          options={{ title: 'Mis entregas', tabBarIcon: ({ color, size }) => <Ionicons name="bicycle" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="history"
          options={{ title: 'Historial', tabBarIcon: ({ color, size }) => <Ionicons name="time" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: 'Perfil', tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" size={size} color={color} /> }}
        />
      </Tabs>
    </RoleGuard>
  );
}
