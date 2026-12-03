import { USER_ROLE, type UserRole } from '../../../shared/constants/roles';
import { ROUTES } from '../../../shared/constants/routes';
import type { DashboardStats } from '../utils/dashboardStats';

export interface StatCardDefinition {
  label: string;
  icon: string;
  color: string;
  roles: UserRole[];
  select: (stats: DashboardStats) => number;
}

export interface QuickLinkDefinition {
  path: string;
  label: string;
  icon: string;
  roles: UserRole[];
}

export const STAT_CARDS: StatCardDefinition[] = [
  { label: 'Total personas', icon: '👥', color: '#2d6a4f', roles: [USER_ROLE.admin], select: (stats) => stats.total },
  { label: 'Usuarios activos', icon: '✅', color: '#16a34a', roles: [USER_ROLE.admin], select: (stats) => stats.active },
  { label: 'Clientes', icon: '🧑‍💼', color: '#2563eb', roles: [USER_ROLE.admin, USER_ROLE.seller], select: (stats) => stats.customers },
  { label: 'Pedidos web por atender', icon: '🌐', color: '#ea580c', roles: [USER_ROLE.admin, USER_ROLE.seller], select: (stats) => stats.pendingWebOrders },
];

export const QUICK_LINKS: QuickLinkDefinition[] = [
  { path: ROUTES.persons, label: 'Gestionar personas', icon: '👥', roles: [USER_ROLE.admin] },
  { path: ROUTES.products, label: 'Gestionar productos', icon: '🌿', roles: [USER_ROLE.admin, USER_ROLE.seller] },
  { path: ROUTES.suppliers, label: 'Gestionar proveedores', icon: '🏭', roles: [USER_ROLE.admin, USER_ROLE.warehouse] },
  { path: ROUTES.purchases, label: 'Registrar compra', icon: '📦', roles: [USER_ROLE.admin, USER_ROLE.warehouse] },
  { path: ROUTES.sales, label: 'Registrar venta', icon: '🛒', roles: [USER_ROLE.admin, USER_ROLE.seller] },
  { path: ROUTES.inventory, label: 'Ver inventario', icon: '📋', roles: [USER_ROLE.admin, USER_ROLE.warehouse] },
  { path: ROUTES.deliveries, label: 'Ver entregas', icon: '🚚', roles: [USER_ROLE.admin, USER_ROLE.courier] },
  { path: ROUTES.analytics, label: 'Ver analytics', icon: '📊', roles: [USER_ROLE.admin] },
];
