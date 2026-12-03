import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { tabScreenOptions } from '@/constants/navigation';
import { RoleGuard } from '@/features/auth/components/role-guard';

const CUSTOMER_ROLES = ['CLIENT'] as const;

export default function CustomerLayout() {
  return (
    <RoleGuard allowedRoles={CUSTOMER_ROLES}>
      <Tabs initialRouteName="index" screenOptions={tabScreenOptions(COLORS.customer)}>
        <Tabs.Screen
          name="index"
          options={{ title: 'Inicio', tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="catalog"
          options={{ title: 'Catálogo', tabBarIcon: ({ color, size }) => <Ionicons name="leaf" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="orders"
          options={{ title: 'Mis pedidos', tabBarIcon: ({ color, size }) => <Ionicons name="receipt" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: 'Perfil', tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" size={size} color={color} /> }}
        />
      </Tabs>
    </RoleGuard>
  );
}
