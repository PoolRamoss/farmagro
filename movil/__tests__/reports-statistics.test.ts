import type { Delivery } from '@/types/delivery.types';
import type { Person } from '@/types/person.types';
import type { Product } from '@/types/product.types';
import type { Sale } from '@/types/sale.types';
import {
  averageTicket,
  buildGeneralKpis,
  buildSalesStatistics,
  filterSalesRows,
  salesByChannel,
  salesByPaymentMethod,
  salesByStatus,
  topProducts,
} from '@/features/reports/utils/sales-statistics';

function sale(overrides: Partial<Sale> & Pick<Sale, 'id' | 'status' | 'total'>): Sale {
  return {
    invoiceNumber: `F001-${overrides.id}`,
    subtotal: 0,
    discount: 0,
    igv: 0,
    customerId: 'PER001',
    sellerId: 'PER002',
    details: [],
    ...overrides,
  };
}

const SALES: Sale[] = [
  sale({ id: 1, status: 'PAID', total: 100, paymentMethod: 'Cash', salesChannel: 'Store', details: [{ productId: 'PRD001', presentationId: 'P', batchId: 'L', quantity: 3, unitPrice: 10, subtotal: 30 }] }),
  sale({ id: 2, status: 'PAID', total: 50.5, paymentMethod: 'Yape', salesChannel: 'Web', details: [{ productId: 'PRD002', presentationId: 'P', batchId: 'L', quantity: 5, unitPrice: 10, subtotal: 50 }] }),
  sale({ id: 3, status: 'PENDING', total: 20, paymentMethod: 'Cash' }),
  sale({ id: 4, status: 'CANCELLED', total: 999, paymentMethod: 'Cash', details: [{ productId: 'PRD001', presentationId: 'P', batchId: 'L', quantity: 50, unitPrice: 1, subtotal: 50 }] }),
];

describe('report statistics', () => {
  it('computes KPIs; revenue only adds PAID sales', () => {
    const deliveries = [{ status: 'PENDING' }, { status: 'ON_THE_WAY' }, { status: 'DELIVERED' }] as Delivery[];
    const persons = [{ active: true }, { active: false }] as Person[];
    const products = [{ active: true }, { active: true }, { active: false }] as Product[];
    expect(buildGeneralKpis(SALES, deliveries, persons, products)).toEqual({
      totalSales: 4,
      revenue: 150.5,
      pendingSales: 1,
      cancelledSales: 1,
      activeDeliveries: 2,
      activePersons: 1,
      activeProducts: 2,
    });
  });

  it('handles empty data without dividing by zero', () => {
    expect(buildGeneralKpis([], [], [], []).revenue).toBe(0);
    expect(averageTicket([])).toBe(0);
    expect(salesByStatus([])).toEqual([]);
    expect(topProducts([], new Map())).toEqual([]);
  });

  it('groups sales by status, payment method and channel, leaving cancelled sales only in the status view', () => {
    expect(salesByStatus(SALES).find((stat) => stat.key === 'PAID')).toEqual({ key: 'PAID', count: 2, amount: 150.5 });
    expect(salesByStatus(SALES).find((stat) => stat.key === 'CANCELLED')?.count).toBe(1);
    expect(salesByPaymentMethod(SALES)[0]).toEqual({ key: 'Cash', count: 2, amount: 120 });
    const channels = salesByChannel(SALES);
    expect(channels.find((stat) => stat.key === 'UNSPECIFIED')?.count).toBe(1);
  });

  it('averages only PAID sales', () => {
    expect(averageTicket(SALES)).toBe(75.25);
  });

  it('ranks products by units, skips cancelled sales and falls back to the id', () => {
    const ranking = topProducts(SALES, new Map([['PRD002', 'Fungicide']]));
    expect(ranking).toEqual([
      { productId: 'PRD002', name: 'Fungicide', quantity: 5 },
      { productId: 'PRD001', name: 'PRD001', quantity: 3 },
    ]);
    expect(topProducts(SALES, new Map(), 1)).toHaveLength(1);
  });

  it('filters rows by status and invoice number', () => {
    expect(filterSalesRows(SALES, 'PAID', '')).toHaveLength(2);
    expect(filterSalesRows(SALES, 'all', 'f001-3').map((row) => row.id)).toEqual([3]);
    expect(filterSalesRows(SALES, 'PENDING', 'f001-1')).toEqual([]);
    expect(filterSalesRows(SALES, 'all', '')).toHaveLength(4);
  });

  it('reports null (not 0) for KPIs whose source failed, and keeps the others', () => {
    const persons = [{ active: true }] as Person[];
    const kpis = buildGeneralKpis([], [], persons, [], { sales: true, deliveries: true, persons: false, products: true });
    expect(kpis).toEqual({
      totalSales: null,
      revenue: null,
      pendingSales: null,
      cancelledSales: null,
      activeDeliveries: null,
      activePersons: 1,
      activeProducts: null,
    });
  });

  it('keeps 0 when a source loaded successfully but has no records', () => {
    const kpis = buildGeneralKpis([], [], [], [], { sales: false, deliveries: false, persons: false, products: false });
    expect(Object.values(kpis)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('returns null statistics when sales failed and real (zero) statistics when sales are just empty', () => {
    expect(buildSalesStatistics([], new Map(), { sales: true, products: false })).toBeNull();
    expect(buildSalesStatistics([], new Map(), { sales: false, products: false })).toEqual({
      byStatus: [],
      byPaymentMethod: [],
      byChannel: [],
      averageTicket: 0,
      topProducts: [],
    });
    expect(buildSalesStatistics(SALES, new Map(), { sales: false, products: false })?.averageTicket).toBe(75.25);
  });

  describe('top products by source state', () => {
    const names = new Map([['PRD002', 'Fungicide']]);

    it('is unavailable (null block) when the sales source failed, even with a loaded catalog', () => {
      expect(buildSalesStatistics(SALES, names, { sales: true, products: false })).toBeNull();
    });

    it('is unavailable when the catalog failed, instead of showing ids', () => {
      const result = buildSalesStatistics(SALES, new Map(), { sales: false, products: true });
      expect(result?.topProducts).toBeNull();
      expect(result?.averageTicket).toBe(75.25);
    });

    it('shows the id for a product missing from a catalog that loaded correctly', () => {
      const result = buildSalesStatistics(SALES, names, { sales: false, products: false });
      expect(result?.topProducts).toEqual([
        { productId: 'PRD002', name: 'Fungicide', quantity: 5 },
        { productId: 'PRD001', name: 'PRD001', quantity: 3 },
      ]);
    });
  });
});
