/**
 * API resources validated by the response guards. Keys are code identifiers;
 * values are the Spanish labels shown to users in error messages.
 */
export const API_RESOURCE_LABELS = {
  auth: 'autenticación',
  persons: 'personas',
  catalogImport: 'la carga masiva',
  products: 'productos',
  suppliers: 'proveedores',
  sales: 'ventas',
  purchases: 'compras',
  deliveries: 'entregas',
  locations: 'ubigeos',
  analytics: 'indicadores analíticos',
} as const;

export type ApiResource = keyof typeof API_RESOURCE_LABELS;
