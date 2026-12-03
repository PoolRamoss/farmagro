import type { Sale } from '@/types/sale.types';

/** Online orders still PENDING: the staff confirms their payment and prepares their delivery. */
export function countPendingWebOrders(sales: readonly Sale[]): number {
  return sales.filter((sale) => sale.salesChannel === 'Web' && sale.status === 'PENDING').length;
}
