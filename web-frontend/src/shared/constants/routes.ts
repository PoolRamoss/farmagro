/** Application paths shared by the router, layouts and feature screens. */
export const ROUTES = {
  home: '/',
  catalog: '/catalog',
  checkout: '/checkout',
  account: '/account',
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  persons: '/persons',
  products: '/products',
  suppliers: '/suppliers',
  sales: '/sales',
  purchases: '/purchases',
  inventory: '/inventory',
  deliveries: '/deliveries',
  analytics: '/analytics',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

/** Tabs of the analytics area (nested under ROUTES.analytics). */
export const ANALYTICS_ROUTES = {
  overview: `${ROUTES.analytics}/overview`,
  persons: `${ROUTES.analytics}/persons`,
  suppliers: `${ROUTES.analytics}/suppliers`,
  salesPurchases: `${ROUTES.analytics}/sales-purchases`,
  products: `${ROUTES.analytics}/products`,
  deliveries: `${ROUTES.analytics}/deliveries`,
} as const;
