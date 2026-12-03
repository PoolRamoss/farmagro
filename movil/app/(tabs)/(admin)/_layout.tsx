import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { tabScreenOptions } from '@/constants/navigation';
import { RoleGuard } from '@/features/auth/components/role-guard';

const ADMIN_ROLES = ['ADMIN'] as const;

export default function AdminLayout() {
  return (
    <RoleGuard allowedRoles={ADMIN_ROLES}>
      <Tabs initialRouteName="index" screenOptions={tabScreenOptions(COLORS.primary)}>
        <Tabs.Screen
          name="index"
          options={{ title: 'Panel', tabBarIcon: ({ color, size }) => <Ionicons name="grid" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="persons"
          options={{ title: 'Personas', tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="products"
          options={{ title: 'Productos', tabBarIcon: ({ color, size }) => <Ionicons name="leaf" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="suppliers"
          options={{ title: 'Proveedores', tabBarIcon: ({ color, size }) => <Ionicons name="business" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="reports"
          options={{ title: 'Reportes', tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: 'Más',
            tabBarIcon: ({ color, size }) => <Ionicons name="ellipsis-horizontal" size={size} color={color} />,
          }}
        />
      </Tabs>
    </RoleGuard>
  );
}
