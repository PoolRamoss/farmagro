import { describe, expect, it } from 'vitest';
import type { Delivery } from '../../deliveries/types/delivery.types';
import type { Sale } from '../../sales/types/sale.types';
import type { SaleDetail } from '../../sales/types/sale.types';
import { canCustomerCancel, describeOrderItems, pickOrderDelivery, UNKNOWN_PRODUCT_LABEL } from './orders';

const order = (status: Sale['status']) => ({ idSale: 1, invoiceNumber: 'B001-0001', status } as Sale);
const delivery = (idDelivery: number, status: Delivery['status']) => ({ idDelivery, status, deliveryType: 'Delivery', reference: 'Pedido web' } as Delivery);

describe('customer orders', () => {
  it('shows the active delivery of an order, or the latest one when all were cancelled', () => {
    expect(pickOrderDelivery([delivery(1, 'CANCELLED'), delivery(2, 'PENDING')])?.idDelivery).toBe(2);
    expect(pickOrderDelivery([delivery(1, 'CANCELLED'), delivery(3, 'CANCELLED')])?.idDelivery).toBe(3);
    expect(pickOrderDelivery([])).toBeNull();
  });

  it('lets the customer cancel only pending orders whose delivery has not left', () => {
    expect(canCustomerCancel({ order: order('PENDING'), delivery: delivery(1, 'PENDING') })).toBe(true);
    expect(canCustomerCancel({ order: order('PENDING'), delivery: null })).toBe(true);
    expect(canCustomerCancel({ order: order('PENDING'), delivery: delivery(1, 'ON_THE_WAY') })).toBe(false);
    expect(canCustomerCancel({ order: order('PAID'), delivery: delivery(1, 'PENDING') })).toBe(false);
  });

  it('describes the items of an order by product name, never by id', () => {
    const details = [
      { mongoIdProduct: 'PRD001', quantity: 2 },
      { mongoIdProduct: 'PRD003', quantity: 1 },
    ] as SaleDetail[];
    const names = new Map([['PRD001', 'Glyphosate 480'], ['PRD003', 'Ammonium Nitrate']]);

    expect(describeOrderItems(details, (id) => names.get(id))).toBe('Glyphosate 480 × 2, Ammonium Nitrate × 1');
  });

  it('labels a product that is no longer in the catalog without showing its id', () => {
    const text = describeOrderItems([{ mongoIdProduct: 'PRD999', quantity: 3 }] as SaleDetail[], () => undefined);

    expect(text).toBe(`${UNKNOWN_PRODUCT_LABEL} × 3`);
    expect(text).not.toContain('PRD999');
  });
});
