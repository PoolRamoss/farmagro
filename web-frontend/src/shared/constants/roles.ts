/**
 * Role codes exactly as the backend serializes `PersonRole` (`toStorageValue`).
 */
export const USER_ROLES = ['ADMIN', 'VEND', 'ALMAC', 'DELIV', 'CLIENT'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Named access to each role code, so routes, menus and rules never repeat the raw strings. */
export const USER_ROLE = {
  admin: 'ADMIN',
  seller: 'VEND',
  warehouse: 'ALMAC',
  courier: 'DELIV',
  customer: 'CLIENT',
} as const satisfies Record<string, UserRole>;

export const STAFF_ROLES: UserRole[] = [USER_ROLE.admin, USER_ROLE.seller, USER_ROLE.warehouse, USER_ROLE.courier];

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  VEND: 'Vendedor',
  ALMAC: 'Almacenero',
  DELIV: 'Repartidor',
  CLIENT: 'Cliente',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  ADMIN: '#dc2626',
  VEND: '#2563eb',
  ALMAC: '#ea580c',
  DELIV: '#7c3aed',
  CLIENT: '#16a34a',
};

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}
