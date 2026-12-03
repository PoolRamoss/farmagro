import { useCallback, useState } from 'react';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { confirmChange } from '../../../shared/utils/confirmation';
import { deliveryService } from '../../deliveries/services/deliveryService';
import { saleService } from '../../sales/services/saleService';
import { pickOrderDelivery, type CustomerOrder } from '../utils/orders';

const NO_ORDERS: CustomerOrder[] = [];

/**
 * Orders of the signed-in customer with their delivery, and the cancellation of a pending order.
 * `cancelNotice` tells the customer whether the order was cancelled or kept.
 */
export function useCustomerOrders(userId: string | undefined, confirm: (message: string) => boolean = (message) => window.confirm(message)) {
  const loadOrders = useCallback(async (signal: AbortSignal): Promise<CustomerOrder[]> => {
    if (!userId) return NO_ORDERS;
    const orders = await saleService.getByCustomer(userId, signal);
    const deliveries = await Promise.all(orders.map((order) => deliveryService.getBySale(order.idSale, signal)));
    return orders.map((order, index) => ({ order, delivery: pickOrderDelivery(deliveries[index]) }));
  }, [userId]);
  const orders = useAsyncResource(loadOrders, NO_ORDERS);
  const cancellation = useAsyncAction();
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const cancelOrder = async ({ order }: CustomerOrder) => {
    setCancelNotice(null);
    const question = `¿Cancelar el pedido ${order.invoiceNumber}? Se anulará también su entrega.`;
    if (!confirmChange(confirm, (message) => setCancelNotice(message), question, `el pedido ${order.invoiceNumber}`)) return;
    const cancelled = await cancellation.run(() => saleService.cancel(order.idSale));
    if (!cancelled) return;
    setCancelNotice(`Pedido ${order.invoiceNumber} cancelado. Su entrega también quedó anulada.`);
    orders.reload();
  };

  return { orders, cancelOrder, isCancelling: cancellation.isPending, cancelError: cancellation.error, cancelNotice };
}
