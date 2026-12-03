import { countPendingWebOrders } from '@/features/dashboard/utils/pending-orders';
import type { Sale } from '@/types/sale.types';

describe('pending web orders', () => {
  it('counts only online orders that are still pending', () => {
    const sales = [
      { salesChannel: 'Web', status: 'PENDING' },
      { salesChannel: 'Store', status: 'PENDING' },
      { salesChannel: 'Web', status: 'PAID' },
      { salesChannel: 'Web', status: 'PENDING' },
    ] as Sale[];
    expect(countPendingWebOrders(sales)).toBe(2);
  });
});
