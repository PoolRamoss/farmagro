import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { DELIVERY_STATUS, type Delivery } from '../../deliveries/types/delivery.types';
import type { Sale } from '../../sales/types/sale.types';

/** A customer's order with the delivery that serves it (the active one, else the latest). */
export interface CustomerOrder {
  order: Sale;
  delivery: Delivery | null;
}

export function pickOrderDelivery(deliveries: readonly Delivery[]): Delivery | null {
  return deliveries.find((delivery) => delivery.status !== DELIVERY_STATUS.cancelled) ?? deliveries[deliveries.length - 1] ?? null;
}

/** Customers may cancel an order while it is pending and its delivery has not left the store. */
export function canCustomerCancel({ order, delivery }: CustomerOrder): boolean {
  return order.status === TRANSACTION_STATUS.pending && (!delivery || delivery.status === DELIVERY_STATUS.pending);
}
