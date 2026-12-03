import { describe, expect, it } from 'vitest';
import type { Person } from '../../persons/types/person.types';
import type { Product } from '../../products/types/product.types';
import { calculateSaleTotals, resolveVoucherType } from './saleCalculations';
import { buildSaleLine, SALE_NOTES_MAX_LENGTH, toSaleRequest, validateSaleDraft, validateSaleHeaderChanges } from './saleDraft';

const PRODUCT: Product = {
  id: 'PRD001',
  name: 'Glyphosate 480',
  brand: 'Bayer',
  description: 'Broad-spectrum systemic herbicide',
  categories: ['Herbicides'],
  status: true,
  presentations: [{ _id: 'PST001', label: 'Jug 1L', sale_price: 38, batches: [{ _id: 'LOT001', status: true }] }],
};

const CUSTOMER: Person = {
  id: 'PER006',
  documentType: 'RUC',
  documentNumber: '20601234567',
  firstNames: 'Agro Valle SAC',
  lastNames: '-',
  phone: '987654321',
  email: 'compras@agrovalle.pe',
  role: 'CLIENT',
  status: true,
};

describe('buildSaleLine', () => {
  it('builds a line with catalog price, presentation and a stable id', () => {
    const result = buildSaleLine(PRODUCT, { quantity: '3', discount: '4' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.line).toMatchObject({
      quantity: 3,
      unitPrice: 38,
      itemDiscount: 4,
      subtotal: 110,
      mongoIdProduct: 'PRD001',
      mongoIdPresentation: 'PST001',
    });
    expect(result.line).not.toHaveProperty('mongoIdBatch'); // the backend assigns the batch by FEFO
    expect(result.line.lineId).toMatch(/^sale-line-/);
  });

  it('rejects a discount larger than the line amount and a non-integer quantity', () => {
    expect(buildSaleLine(PRODUCT, { quantity: '1', discount: '50' })).toEqual({
      ok: false,
      errors: { discount: 'El descuento no puede superar el importe de la línea.' },
    });
    expect(buildSaleLine(PRODUCT, { quantity: '1.5', discount: '0' })).toMatchObject({
      ok: false,
      errors: { quantity: 'La cantidad debe ser un entero mayor a 0.' },
    });
  });

  it('rejects products without a sellable presentation', () => {
    const withoutPrice: Product = { ...PRODUCT, presentations: [] };
    expect(buildSaleLine(withoutPrice, { quantity: '1', discount: '0' })).toMatchObject({
      ok: false,
      errors: { product: 'El producto no tiene presentación, lote o precio disponible.' },
    });
  });
});

describe('sale totals and payload', () => {
  it('applies 18% IGV rounded to cents', () => {
    expect(calculateSaleTotals([
      { quantity: 1, unitPrice: 10.1, itemDiscount: 0 },
      { quantity: 1, unitPrice: 0.2, itemDiscount: 0 },
    ])).toEqual({ subtotal: 10.3, discount: 0, igv: 1.85, total: 12.15 });
  });

  it('sends the gross subtotal and the summed line discounts, as the backend validates', () => {
    const discounted = buildSaleLine(PRODUCT, { quantity: '2', discount: '3' });
    const plain = buildSaleLine(PRODUCT, { quantity: '1', discount: '0' });
    if (!discounted.ok || !plain.ok) throw new Error('expected valid lines');

    const request = toSaleRequest({
      customer: CUSTOMER,
      channel: 'Store',
      paymentMethod: 'Cash',
      notes: '',
      lines: [discounted.line, plain.line],
      sellerId: 'PER002',
      paidNow: true,
    });

    // 3 × 38 = 114 gross, 3 discount, IGV on 111 = 19.98
    expect(request).toMatchObject({ subtotal: 114, discount: 3, igv: 19.98, total: 130.98 });
    expect(request.details.map((detail) => detail.itemDiscount)).toEqual([3, 0]);
  });

  it('issues an invoice for RUC customers and strips client-only fields from details', () => {
    const line = buildSaleLine(PRODUCT, { quantity: '2', discount: '0' });
    if (!line.ok) throw new Error('expected a valid line');

    const request = toSaleRequest({
      customer: CUSTOMER,
      channel: 'Store',
      paymentMethod: 'Cash',
      notes: '  ',
      lines: [line.line],
      sellerId: 'PER002',
      paidNow: true,
    });

    expect(resolveVoucherType('RUC')).toBe('INVOICE');
    expect(request.voucherType).toBe('INVOICE');
    expect(request.invoiceNumber).toBeUndefined(); // assigned by the backend (F001 series for RUC)
    expect(request).toMatchObject({ subtotal: 76, igv: 13.68, total: 89.68, status: 'PAID', notes: undefined });
    expect(request.details[0]).not.toHaveProperty('lineId');
    expect(request.details[0]).not.toHaveProperty('productName');
    expect(request.saleDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  it('requires a customer and at least one line', () => {
    expect(validateSaleDraft({
      customer: undefined,
      channel: 'Store',
      paymentMethod: 'Cash',
      notes: '',
      lines: [],
      sellerId: 'PER002',
      paidNow: true,
    })).toEqual({
      customer: 'Selecciona el cliente comprador.',
      lines: 'Agrega al menos un producto a la venta.',
    });
  });
});

describe('validateSaleHeaderChanges', () => {
  const header = { paymentMethod: 'Cash', salesChannel: 'Store' } as const;

  it('accepts notes up to the backend limit, ignoring surrounding spaces', () => {
    expect(validateSaleHeaderChanges({ ...header, notes: `  ${'a'.repeat(SALE_NOTES_MAX_LENGTH)}  ` })).toEqual({});
  });

  it('explains on the notes field that they are too long', () => {
    expect(validateSaleHeaderChanges({ ...header, notes: 'a'.repeat(SALE_NOTES_MAX_LENGTH + 1) })).toEqual({
      notes: 'Las notas no pueden superar los 200 caracteres.',
    });
  });
});
