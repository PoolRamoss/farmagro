/*
 * Sale codes exchanged with the backend (`SaleDTO`). Each code is written once, here: the types
 * (`SalesChannel`, `PaymentMethod`, `VoucherType`), the response guards and every consumer derive from
 * these objects, so no other file repeats the raw strings.
 */
import { isOneOf } from '../../../shared/api/responseGuards';

/** Sales channel codes (`SaleDTO.salesChannel`). */
export const SALES_CHANNEL = {
  store: 'Store',
  whatsApp: 'WhatsApp',
  web: 'Web',
  phone: 'Phone',
  other: 'Other',
} as const;
export type SalesChannel = (typeof SALES_CHANNEL)[keyof typeof SALES_CHANNEL];

/** Payment method codes (`SaleDTO.paymentMethod`). */
export const PAYMENT_METHOD = {
  cash: 'Cash',
  transfer: 'Transfer',
  yape: 'Yape',
  plin: 'Plin',
} as const;
export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

/** Voucher type codes (`SaleDTO.voucherType`): companies (RUC) get an invoice, everyone else a receipt. */
export const VOUCHER_TYPE = {
  receipt: 'RECEIPT',
  invoice: 'INVOICE',
} as const;
export type VoucherType = (typeof VOUCHER_TYPE)[keyof typeof VOUCHER_TYPE];

/** Type guards of the codes above: used to read API responses and the values of the sale forms' selects. */
export const isSalesChannel = isOneOf(Object.values(SALES_CHANNEL));
export const isPaymentMethod = isOneOf(Object.values(PAYMENT_METHOD));
export const isVoucherType = isOneOf(Object.values(VOUCHER_TYPE));

export const SALES_CHANNELS: ReadonlyArray<{ value: SalesChannel; label: string; icon: string }> = [
  { value: SALES_CHANNEL.store, label: 'Tienda', icon: '🏪' },
  { value: SALES_CHANNEL.whatsApp, label: 'WhatsApp', icon: '💬' },
  { value: SALES_CHANNEL.web, label: 'Web', icon: '🌐' },
  { value: SALES_CHANNEL.phone, label: 'Teléfono', icon: '📞' },
  { value: SALES_CHANNEL.other, label: 'Otro', icon: '📋' },
];

/** Channels available when registering a sale at the counter (web sales come from checkout). */
export const COUNTER_CHANNELS = SALES_CHANNELS.filter((channel) => channel.value !== SALES_CHANNEL.web);

export const PAYMENT_METHODS: ReadonlyArray<{ value: PaymentMethod; label: string }> = [
  { value: PAYMENT_METHOD.cash, label: 'Efectivo' },
  { value: PAYMENT_METHOD.yape, label: 'Yape' },
  { value: PAYMENT_METHOD.plin, label: 'Plin' },
  { value: PAYMENT_METHOD.transfer, label: 'Transferencia bancaria' },
];

export const VOUCHER_LABELS: Record<VoucherType, string> = {
  RECEIPT: 'Boleta',
  INVOICE: 'Factura',
};

export function getChannelLabel(channel: SalesChannel | undefined): string {
  const match = SALES_CHANNELS.find((option) => option.value === channel);
  return match ? `${match.icon} ${match.label}` : '—';
}

export function getPaymentMethodLabel(method: PaymentMethod | undefined): string {
  return PAYMENT_METHODS.find((option) => option.value === method)?.label ?? '—';
}
