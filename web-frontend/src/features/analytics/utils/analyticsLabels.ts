import { getCategoryLabel } from '../../../shared/constants/productCategories';
import { isUserRole, ROLE_LABELS } from '../../../shared/constants/roles';
import { isTransactionStatus, TRANSACTION_STATUS_CONFIG } from '../../../shared/constants/transactionStatus';
import { DELIVERY_STATUS_CONFIG, DELIVERY_TYPE_CONFIG } from '../../deliveries/constants/deliveryOptions';
import { isDeliveryStatus, isDeliveryType } from '../../deliveries/types/delivery.types';
import { PAYMENT_METHODS, SALES_CHANNELS } from '../../sales/constants/saleOptions';

/** Palette for categorical charts (brand greens, from dark to light). */
export const CHART_PALETTE = ['#1b4332', '#2d6a4f', '#40916c', '#52b788', '#74c69d', '#95d5b2', '#b7e4c7', '#d8f3dc'];

export const UNKNOWN_KEY = 'UNKNOWN';

export function colorAt(index: number): string {
  return CHART_PALETTE[index % CHART_PALETTE.length];
}

export function roleLabel(key: string): string {
  return isUserRole(key) ? ROLE_LABELS[key] : key;
}

export function transactionStatusLabel(key: string): string {
  return isTransactionStatus(key) ? TRANSACTION_STATUS_CONFIG[key].label : key;
}

export function transactionStatusColor(key: string, index: number): string {
  return isTransactionStatus(key) ? TRANSACTION_STATUS_CONFIG[key].color : colorAt(index);
}

export function deliveryStatusLabel(key: string): string {
  return isDeliveryStatus(key) ? DELIVERY_STATUS_CONFIG[key].label : key;
}

export function deliveryStatusColor(key: string, index: number): string {
  return isDeliveryStatus(key) ? DELIVERY_STATUS_CONFIG[key].color : colorAt(index);
}

export function deliveryTypeLabel(key: string): string {
  return isDeliveryType(key) ? DELIVERY_TYPE_CONFIG[key].label : key;
}

export function channelLabel(key: string): string {
  return SALES_CHANNELS.find((channel) => channel.value === key)?.label ?? key;
}

export function paymentMethodLabel(key: string): string {
  return PAYMENT_METHODS.find((method) => method.value === key)?.label ?? key;
}

export function categoryLabel(key: string): string {
  return key === UNKNOWN_KEY ? 'Sin categoría' : getCategoryLabel(key);
}

export function toxicityLabel(key: string): string {
  return key === UNKNOWN_KEY ? 'Sin clasificar' : `Toxicidad ${key}`;
}
