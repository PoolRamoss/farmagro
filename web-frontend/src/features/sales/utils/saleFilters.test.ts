import { describe, expect, it } from 'vitest';
import type { Sale } from '../types/sale.types';
import { calculateSaleKpis, countActiveSaleFilters, DEFAULT_SALE_FILTERS, filterSales } from './saleFilters';

function sale(overrides: Partial<Sale>): Sale {
  return {
    idSale: 1, invoiceNumber: 'B001-1000', subtotal: 0, discount: 0, igv: 0, total: 100,
    status: 'PAID', mongoIdCustomer: 'PER006', mongoIdUser: 'PER002', details: [],
    salesChannel: 'Store', saleDate: '2026-11-10T10:00:00', ...overrides,
  };
}

const SALES = [
  sale({ idSale: 1, total: 100, status: 'PAID', salesChannel: 'Store' }),
  sale({ idSale: 2, total: 50.5, status: 'PENDING', salesChannel: 'Web', invoiceNumber: 'B001-2000', saleDate: '2026-11-12T23:30:00' }),
  sale({ idSale: 3, total: 30, status: 'CANCELLED', salesChannel: 'Web', notes: 'cliente frecuente' }),
];

describe('sale filters', () => {
  it('combines channel, business-day range and text search', () => {
    expect(filterSales(SALES, { ...DEFAULT_SALE_FILTERS, channel: 'Web' }).map((s) => s.idSale)).toEqual([2, 3]);
    expect(filterSales(SALES, { ...DEFAULT_SALE_FILTERS, dateFrom: '2026-11-12', dateTo: '2026-11-12' }).map((s) => s.idSale)).toEqual([2]);
    expect(filterSales(SALES, { ...DEFAULT_SALE_FILTERS, search: 'FRECUENTE' }).map((s) => s.idSale)).toEqual([3]);
  });

  it('summarizes amounts by status and counts active filters', () => {
    expect(calculateSaleKpis(SALES)).toEqual({ paidAmount: 100, pendingAmount: 50.5, cancelledCount: 1, totalCount: 3 });
    expect(countActiveSaleFilters({ ...DEFAULT_SALE_FILTERS, status: 'PAID', dateTo: '2026-11-30' })).toBe(2);
  });
});
