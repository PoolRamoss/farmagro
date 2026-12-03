import { describe, expect, it } from 'vitest';
import type { Purchase } from '../types/purchase.types';
import { calculatePurchaseKpis, countActivePurchaseFilters, DEFAULT_PURCHASE_FILTERS } from './purchaseFilters';

function purchase(overrides: Partial<Purchase>): Purchase {
  return {
    idPurchase: 1, invoiceNumber: 'F001-100', subtotal: 0, igv: 0, total: 100,
    status: 'PAID', mongoIdSupplier: 'SUP001', mongoIdUser: 'PER002', details: [], ...overrides,
  };
}

describe('purchase filters', () => {
  it('summarizes amounts by status', () => {
    const purchases = [
      purchase({ idPurchase: 1, total: 100, status: 'PAID' }),
      purchase({ idPurchase: 2, total: 40.5, status: 'PENDING' }),
      purchase({ idPurchase: 3, total: 25, status: 'CANCELLED' }),
    ];
    expect(calculatePurchaseKpis(purchases)).toEqual({ paidAmount: 100, pendingAmount: 40.5, cancelledCount: 1, totalCount: 3 });
  });

  it('counts the active filters', () => {
    expect(countActivePurchaseFilters(DEFAULT_PURCHASE_FILTERS)).toBe(0);
    expect(countActivePurchaseFilters({ ...DEFAULT_PURCHASE_FILTERS, status: 'PENDING', supplierId: 'SUP001' })).toBe(2);
  });
});
