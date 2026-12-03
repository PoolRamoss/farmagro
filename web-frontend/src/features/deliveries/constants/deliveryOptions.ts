import type { StatusAppearance } from '../../../shared/constants/transactionStatus';
import { DELIVERY_STATUS, type DeliveryStatus, type DeliveryType } from '../types/delivery.types';

export const DELIVERY_STATUS_CONFIG: Record<DeliveryStatus, StatusAppearance> = {
  PENDING: { label: 'Pendiente', background: '#fef9c3', color: '#ca8a04' },
  ON_THE_WAY: { label: 'En camino', background: '#e0f2fe', color: '#0284c7' },
  DELIVERED: { label: 'Entregado', background: '#dcfce7', color: '#16a34a' },
  CANCELLED: { label: 'Anulado', background: '#fee2e2', color: '#dc2626' },
};

export const DELIVERY_TYPE_CONFIG: Record<DeliveryType, { label: string; icon: string }> = {
  Delivery: { label: 'Delivery', icon: '🚚' },
  Pickup: { label: 'Recojo', icon: '🏪' },
  Courier: { label: 'Courier', icon: '📦' },
};

/** Linear progression of a delivery. */
export const NEXT_DELIVERY_STATUS: Partial<Record<DeliveryStatus, DeliveryStatus>> = {
  [DELIVERY_STATUS.pending]: DELIVERY_STATUS.onTheWay,
  [DELIVERY_STATUS.onTheWay]: DELIVERY_STATUS.delivered,
};

export function canCancelDelivery(status: DeliveryStatus): boolean {
  return status === DELIVERY_STATUS.pending || status === DELIVERY_STATUS.onTheWay;
}
