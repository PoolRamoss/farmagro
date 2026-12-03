import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { tabScreenOptions } from '@/constants/navigation';
import { RoleGuard } from '@/features/auth/components/role-guard';

const WAREHOUSE_ROLES = ['ALMAC'] as const;

export default function WarehouseLayout() {
  return (
    <RoleGuard allowedRoles={WAREHOUSE_ROLES}>
      <Tabs initialRouteName="index" screenOptions={tabScreenOptions(COLORS.warehouse)}>
        <Tabs.Screen
          name="index"
          options={{ title: 'Alertas', tabBarIcon: ({ color, size }) => <Ionicons name="warning" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="inventory"
          options={{ title: 'Inventario', tabBarIcon: ({ color, size }) => <Ionicons name="cube" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="receiving"
          options={{ title: 'Recepción', tabBarIcon: ({ color, size }) => <Ionicons name="download" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: 'Perfil', tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" size={size} color={color} /> }}
        />
      </Tabs>
    </RoleGuard>
  );
}
