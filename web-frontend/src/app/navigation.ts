import { USER_ROLE, type UserRole } from '../shared/constants/roles';
import { ROUTES } from '../shared/constants/routes';
import type { AdminNavItem } from './layouts/AdminLayout';

interface RoleNavItem extends AdminNavItem {
  roles: UserRole[];
}

/** Admin menu definition: each entry lists the roles allowed to see it. */
const ADMIN_NAV_ITEMS: RoleNavItem[] = [
  { path: ROUTES.dashboard, label: 'Dashboard', icon: 'dashboard', roles: [USER_ROLE.admin, USER_ROLE.seller, USER_ROLE.warehouse, USER_ROLE.courier] },
  { path: ROUTES.persons, label: 'Personas', icon: 'persons', roles: [USER_ROLE.admin] },
  { path: ROUTES.products, label: 'Productos', icon: 'products', roles: [USER_ROLE.admin, USER_ROLE.seller] },
  { path: ROUTES.suppliers, label: 'Proveedores', icon: 'suppliers', roles: [USER_ROLE.admin, USER_ROLE.warehouse] },
  { path: ROUTES.sales, label: 'Ventas', icon: 'sales', roles: [USER_ROLE.admin, USER_ROLE.seller] },
  { path: ROUTES.purchases, label: 'Compras', icon: 'purchases', roles: [USER_ROLE.admin, USER_ROLE.warehouse] },
  { path: ROUTES.inventory, label: 'Inventario', icon: 'inventory', roles: [USER_ROLE.admin, USER_ROLE.warehouse] },
  { path: ROUTES.deliveries, label: 'Entregas', icon: 'deliveries', roles: [USER_ROLE.admin, USER_ROLE.courier] },
  { path: ROUTES.analytics, label: 'Analytics', icon: 'analytics', badge: USER_ROLE.admin, roles: [USER_ROLE.admin] },
];

export function getAdminNavItems(role: UserRole): AdminNavItem[] {
  return ADMIN_NAV_ITEMS
    .filter((item) => item.roles.includes(role))
    .map(({ roles: _roles, ...item }) => item);
}
