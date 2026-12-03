import { NO_FAILURES, UNSPECIFIED_KEY, type CategoryStat, type GeneralKpis, type SalesStatistics, type SourceFailures, type TopProduct } from '../report.types';
import type { Delivery } from '@/types/delivery.types';
import type { Person } from '@/types/person.types';
import type { Product } from '@/types/product.types';
import type { Sale, TransactionStatus } from '@/types/sale.types';
import { roundMoney } from '@/utils/money';
import { matchesQuery } from '@/utils/search';

export type SalesStatusFilter = TransactionStatus | 'all';

const DEFAULT_TOP_LIMIT = 5;

export function buildGeneralKpis(
  sales: readonly Sale[],
  deliveries: readonly Delivery[],
  persons: readonly Person[],
  products: readonly Product[],
  failed: SourceFailures = NO_FAILURES,
): GeneralKpis {
  const fromSales = (compute: () => number) => (failed.sales ? null : compute());
  return {
    totalSales: fromSales(() => sales.length),
    revenue: fromSales(() => roundMoney(sales.filter((sale) => sale.status === 'PAID').reduce((sum, sale) => sum + sale.total, 0))),
    pendingSales: fromSales(() => sales.filter((sale) => sale.status === 'PENDING').length),
    cancelledSales: fromSales(() => sales.filter((sale) => sale.status === 'CANCELLED').length),
    activeDeliveries: failed.deliveries
      ? null
      : deliveries.filter((delivery) => delivery.status === 'PENDING' || delivery.status === 'ON_THE_WAY').length,
    activePersons: failed.persons ? null : persons.filter((person) => person.active).length,
    activeProducts: failed.products ? null : products.filter((product) => product.active).length,
  };
}

function groupSales(sales: readonly Sale[], keyOf: (sale: Sale) => string | undefined): CategoryStat[] {
  const buckets = new Map<string, CategoryStat>();
  for (const sale of sales) {
    const key = keyOf(sale) ?? UNSPECIFIED_KEY;
    const bucket = buckets.get(key) ?? { key, count: 0, amount: 0 };
    bucket.count += 1;
    bucket.amount = roundMoney(bucket.amount + sale.total);
    buckets.set(key, bucket);
  }
  return [...buckets.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

export const salesByStatus = (sales: readonly Sale[]): CategoryStat[] => groupSales(sales, (sale) => sale.status);

const notCancelled = (sales: readonly Sale[]) => sales.filter((sale) => sale.status !== 'CANCELLED');

/** Cancelled sales only appear in the status breakdown; they never count by payment method or channel. */
export const salesByPaymentMethod = (sales: readonly Sale[]): CategoryStat[] =>
  groupSales(notCancelled(sales), (sale) => sale.paymentMethod);

export const salesByChannel = (sales: readonly Sale[]): CategoryStat[] =>
  groupSales(notCancelled(sales), (sale) => sale.salesChannel);

/** Average `total` of PAID sales; 0 when there are none. */
export function averageTicket(sales: readonly Sale[]): number {
  const paid = sales.filter((sale) => sale.status === 'PAID');
  if (paid.length === 0) return 0;
  return roundMoney(paid.reduce((sum, sale) => sum + sale.total, 0) / paid.length);
}

/**
 * Best sellers by units from `details`, ignoring cancelled sales. `names` maps product id to name;
 * an unknown id falls back to the id itself.
 */
export function topProducts(
  sales: readonly Sale[],
  names: ReadonlyMap<string, string>,
  limit: number = DEFAULT_TOP_LIMIT,
): TopProduct[] {
  const quantities = new Map<string, number>();
  for (const sale of sales) {
    if (sale.status === 'CANCELLED') continue;
    for (const detail of sale.details) {
      quantities.set(detail.productId, (quantities.get(detail.productId) ?? 0) + detail.quantity);
    }
  }
  return [...quantities.entries()]
    .map(([productId, quantity]) => ({ productId, name: names.get(productId) ?? productId, quantity }))
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** Rows of the detail table: filtered by status and by invoice number (accent-insensitive). */
export function filterSalesRows(sales: readonly Sale[], status: SalesStatusFilter, query: string): Sale[] {
  return sales.filter(
    (sale) => (status === 'all' || sale.status === status) && matchesQuery(query, [sale.invoiceNumber]),
  );
}

/**
 * All sales-derived indicators at once, or `null` when the sales request failed. Top products are `null`
 * when the catalog failed; with a loaded catalog, an unknown product id is shown as its id.
 */
export function buildSalesStatistics(
  sales: readonly Sale[],
  names: ReadonlyMap<string, string>,
  failed: Pick<SourceFailures, 'sales' | 'products'>,
): SalesStatistics | null {
  if (failed.sales) return null;
  return {
    byStatus: salesByStatus(sales),
    byPaymentMethod: salesByPaymentMethod(sales),
    byChannel: salesByChannel(sales),
    averageTicket: averageTicket(sales),
    topProducts: failed.products ? null : topProducts(sales, names),
  };
}
