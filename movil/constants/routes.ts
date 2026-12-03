import type { Href } from 'expo-router';
import type { Role } from '@/types/person.types';

/** Route group that holds the tab bars of every role (app/(tabs)/). */
export const TABS_SEGMENT = '(tabs)';

/** Route group inside app/(tabs)/ that hosts each role's tabs. */
export const ROLE_GROUPS: Record<Role, string> = {
  ADMIN: '(admin)',
  VEND: '(seller)',
  ALMAC: '(warehouse)',
  DELIV: '(courier)',
  CLIENT: '(customer)',
};

/**
 * expo-router treats group segments as optional when it resolves an href, so '/(admin)' opens
 * app/(tabs)/(admin)/index.tsx, and the reminders already scheduled with '/(warehouse)' keep opening the right tab.
 */
export const ROLE_HOME_ROUTES: Record<Role, Href> = {
  ADMIN: '/(admin)',
  VEND: '/(seller)',
  ALMAC: '/(warehouse)',
  DELIV: '/(courier)',
  CLIENT: '/(customer)',
};

/**
 * Tab screens of each role group (file names under app/(tabs)/(group), index excluded). Groups do not appear in
 * web URLs, so /profile exists in four groups; this list lets a reload land on the user's own copy.
 */
export const ROLE_SCREENS: Record<Role, readonly string[]> = {
  ADMIN: ['persons', 'products', 'suppliers', 'reports', 'more'],
  VEND: ['sales', 'customers', 'profile'],
  ALMAC: ['inventory', 'receiving', 'profile'],
  DELIV: ['history', 'profile'],
  CLIENT: ['catalog', 'orders', 'profile'],
};

export const LOGIN_ROUTE: Href = '/auth/login';
export const AUTH_SEGMENT = 'auth';

/** Roles allowed to open each shared detail screen. */
export const DETAIL_ROUTE_ROLES: Record<'person' | 'product' | 'supplier', readonly Role[]> = {
  person: ['ADMIN', 'VEND'],
  product: ['ADMIN', 'ALMAC', 'VEND', 'CLIENT'],
  supplier: ['ADMIN'],
};

/** Roles allowed to edit from each shared detail screen. */
export const DETAIL_EDIT_ROLES: Record<'person' | 'product' | 'supplier', readonly Role[]> = {
  person: ['ADMIN'],
  product: ['ADMIN', 'ALMAC'],
  supplier: ['ADMIN'],
};

/** Backend id formats (PER001, PRD001, SUP001); anything else in the URL is rejected before fetching. */
export const DETAIL_ID_PATTERNS: Record<'person' | 'product' | 'supplier', RegExp> = {
  person: /^PER\d{3,7}$/,
  product: /^PRD\d{3,7}$/,
  supplier: /^SUP\d{3,7}$/,
};

export const personDetailRoute = (id: string): Href => ({ pathname: '/details/person/[id]', params: { id } });
export const productDetailRoute = (id: string): Href => ({ pathname: '/details/product/[id]', params: { id } });
export const supplierDetailRoute = (id: string): Href => ({ pathname: '/details/supplier/[id]', params: { id } });
