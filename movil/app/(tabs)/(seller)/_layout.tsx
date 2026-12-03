import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { tabScreenOptions } from '@/constants/navigation';
import { RoleGuard } from '@/features/auth/components/role-guard';

const SELLER_ROLES = ['VEND'] as const;

export default function SellerLayout() {
  return (
    <RoleGuard allowedRoles={SELLER_ROLES}>
      <Tabs initialRouteName="index" screenOptions={tabScreenOptions(COLORS.seller)}>
        <Tabs.Screen
          name="index"
          options={{ title: 'Nueva venta', tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="sales"
          options={{ title: 'Ventas', tabBarIcon: ({ color, size }) => <Ionicons name="receipt" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="customers"
          options={{ title: 'Clientes', tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color} /> }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: 'Perfil', tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" size={size} color={color} /> }}
        />
      </Tabs>
    </RoleGuard>
  );
}
