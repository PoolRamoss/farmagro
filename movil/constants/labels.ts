import type { DeliveryStatus, DeliveryType } from '@/types/delivery.types';
import type { PersonDocumentType, Role } from '@/types/person.types';
import type { ToxicityLevel } from '@/types/product.types';
import type { PaymentMethod, SalesChannel, TransactionStatus, VoucherType } from '@/types/sale.types';

// User-facing Spanish copy for backend enum values; the enum values themselves stay as the API sends them.

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  VEND: 'Vendedor',
  ALMAC: 'Almacenero',
  DELIV: 'Repartidor',
  CLIENT: 'Cliente',
};

export const DOCUMENT_TYPE_LABELS: Record<PersonDocumentType, string> = {
  DNI: 'DNI',
  CE: 'Carné de Extranjería',
  RUC: 'RUC',
  PAS: 'Pasaporte',
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  PENDING: 'Pendiente',
  PAID: 'Pagado',
  CANCELLED: 'Anulado',
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  PENDING: 'Pendiente',
  ON_THE_WAY: 'En camino',
  DELIVERED: 'Entregado',
  CANCELLED: 'Anulado',
};

export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  Delivery: 'Delivery',
  Pickup: 'Recojo en tienda',
  Courier: 'Courier',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  Cash: 'Efectivo',
  Transfer: 'Transferencia',
  Yape: 'Yape',
  Plin: 'Plin',
};

export const SALES_CHANNEL_LABELS: Record<SalesChannel, string> = {
  Store: 'Tienda',
  WhatsApp: 'WhatsApp',
  Web: 'Web',
  Phone: 'Teléfono',
  Other: 'Otro',
};

export const VOUCHER_TYPE_LABELS: Record<VoucherType, string> = {
  RECEIPT: 'Boleta',
  INVOICE: 'Factura',
};

export const TOXICITY_LABELS: Record<ToxicityLevel, string> = {
  I: 'Clase I — Extremadamente tóxico',
  II: 'Clase II — Altamente tóxico',
  III: 'Clase III — Moderadamente tóxico',
  IV: 'Clase IV — Ligeramente tóxico',
};

export const ACTIVE_STATUS_LABELS = { active: 'Activo', inactive: 'Inactivo' } as const;

// Product categories reach the app as the English names the backend stores; people read them in Spanish.
export const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  Herbicides: 'Herbicidas',
  Insecticides: 'Insecticidas',
  Fungicides: 'Fungicidas',
  Fertilizers: 'Fertilizantes',
  Acaricides: 'Acaricidas',
  Nematicides: 'Nematicidas',
  Rodenticides: 'Rodenticidas',
  Biostimulants: 'Bioestimulantes',
};

/** Spanish name of a category; a category the app does not know is shown as it came. */
export function getCategoryLabel(category: string): string {
  return PRODUCT_CATEGORY_LABELS[category] ?? category;
}
