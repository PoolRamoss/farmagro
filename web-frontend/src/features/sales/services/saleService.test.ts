import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { toSale } from './saleService';

const SALE = {
  idSale: 12,
  invoiceNumber: 'B001-0012',
  subtotal: '100.00',
  discount: 0,
  igv: '18.00',
  total: 118,
  status: 'PAID',
  details: [{ idSaleDetail: 3, quantity: 2, unitPrice: '50.00', itemDiscount: 0 }],
};

function invalidResponse(run: () => unknown) {
  try {
    run();
  } catch (error) {
    return error instanceof ApiError && error.kind === 'invalid-response';
  }
  return false;
}

describe('toSale', () => {
  it('reads amounts sent as JSON numbers or BigDecimal strings', () => {
    const sale = toSale(SALE);

    expect(sale).toMatchObject({ idSale: 12, subtotal: 100, discount: 0, igv: 18, total: 118, status: 'PAID' });
    expect(sale?.details[0]).toMatchObject({ quantity: 2, unitPrice: 50, itemDiscount: 0, subtotal: 100 });
  });

  it('rejects a sale whose amounts are missing or not numeric instead of showing zero', () => {
    const { total: _total, ...withoutTotal } = SALE;

    expect(invalidResponse(() => toSale(withoutTotal))).toBe(true);
    expect(invalidResponse(() => toSale({ ...SALE, igv: 'n/a' }))).toBe(true);
    expect(invalidResponse(() => toSale({ ...SALE, details: [{ quantity: 2, itemDiscount: 0 }] }))).toBe(true);
  });

  it('rejects an unknown status instead of reading it as pending', () => {
    expect(invalidResponse(() => toSale({ ...SALE, status: 'REFUNDED' }))).toBe(true);
  });

  it('skips rows that are not sales at all', () => {
    expect(toSale(null)).toBeNull();
    expect(toSale({ invoiceNumber: 'B001-0001' })).toBeNull();
  });
});
