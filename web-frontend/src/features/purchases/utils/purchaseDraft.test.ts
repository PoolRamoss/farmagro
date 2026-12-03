import { describe, expect, it } from 'vitest';
import type { Product } from '../../products/types/product.types';
import { buildPurchaseLine, EMPTY_PURCHASE_LINE, NEW_BATCH_CHOICE, toPurchaseRequest, validatePurchaseDraft } from './purchaseDraft';

const PRODUCT: Product = {
  id: 'PRD002',
  name: 'Cypermethrin 25',
  brand: 'Syngenta',
  description: 'Pyrethroid contact insecticide',
  categories: ['Insecticides'],
  status: true,
  presentations: [{ _id: 'PST002', batches: [{ _id: 'LOT002' }] }],
};

describe('purchase draft validation', () => {
  it('reports every invalid header field before calling the service', () => {
    const errors = validatePurchaseDraft(
      { invoiceNumber: 'factura 1', supplierId: '', expectedDeliveryDate: '2026-01-01', notes: '' },
      [],
      '2026-11-12',
    );

    expect(errors).toEqual({
      invoiceNumber: 'Usa el formato SERIE-NÚMERO, por ejemplo F001-000123.',
      supplierId: 'Selecciona el proveedor.',
      expectedDeliveryDate: 'La fecha de entrega no puede ser anterior a hoy.',
      lines: 'Agrega al menos un producto a la compra.',
    });
  });

  it('validates quantity and unit cost of each purchase line', () => {
    expect(buildPurchaseLine(PRODUCT, { ...EMPTY_PURCHASE_LINE, quantity: '0', unitPrice: '-2' })).toEqual({
      ok: false,
      errors: {
        quantity: 'La cantidad debe ser un entero mayor a 0.',
        unitPrice: 'El costo unitario debe ser mayor a 0.',
      },
    });
  });

  it('builds the payload with totals, normalized voucher and the signed-in user', () => {
    const line = buildPurchaseLine(PRODUCT, { ...EMPTY_PURCHASE_LINE, quantity: '10', unitPrice: '12.5' });
    if (!line.ok) throw new Error('expected a valid line');

    // The purchase moment is fixed so that the expected delivery stays in the future whatever today is.
    const request = toPurchaseRequest(
      { invoiceNumber: 'f001-000123', supplierId: 'SUP001', expectedDeliveryDate: '2026-12-01', notes: '' },
      [line.line],
      'PER003',
      '2026-11-14T15:30:00',
    );

    expect(request).toMatchObject({
      invoiceNumber: 'F001-000123',
      mongoIdSupplier: 'SUP001',
      mongoIdUser: 'PER003',
      expectedDeliveryDate: '2026-12-01T00:00:00',
      subtotal: 125,
      igv: 22.5,
      total: 147.5,
    });
    expect(request.details).toEqual([
      { quantity: 10, unitPrice: 12.5, subtotal: 125, mongoIdProduct: 'PRD002', mongoIdPresentation: 'PST002', mongoIdBatch: 'LOT002' },
    ]);
  });

  it('sends the purchase moment as the expected delivery when it is today, so the backend accepts it', () => {
    const line = buildPurchaseLine(PRODUCT, { ...EMPTY_PURCHASE_LINE, quantity: '1', unitPrice: '5' });
    if (!line.ok) throw new Error('expected a valid line');

    const request = toPurchaseRequest(
      { invoiceNumber: 'F001-1', supplierId: 'SUP001', expectedDeliveryDate: '2026-11-14', notes: '' },
      [line.line],
      'PER003',
      '2026-11-14T15:30:00',
    );

    expect(request.purchaseDate).toBe('2026-11-14T15:30:00');
    expect(request.expectedDeliveryDate).toBe('2026-11-14T15:30:00');
  });
});

describe('purchase line batch', () => {
  const EXPIRED_ONLY: Product = { ...PRODUCT, presentations: [{ _id: 'PST002', batches: [{ _id: 'LOT002', expiration_date: '2020-01-01' }] }] };

  it('defaults to a new batch when every batch expired and asks for its number and expiration', () => {
    expect(buildPurchaseLine(EXPIRED_ONLY, { ...EMPTY_PURCHASE_LINE, unitPrice: '5' }, '2026-11-14')).toEqual({
      ok: false,
      errors: { batchNumber: 'Indica el número del lote.', expirationDate: 'Indica el vencimiento del lote.' },
    });
  });

  it('sends a new batch instead of a batch id and rejects inconsistent dates', () => {
    const input = { ...EMPTY_PURCHASE_LINE, unitPrice: '5', batchChoice: NEW_BATCH_CHOICE, batchNumber: ' L-2027 ', expirationDate: '2028-01-31' };
    const result = buildPurchaseLine(PRODUCT, input, '2026-11-14');
    if (!result.ok) throw new Error('expected a valid line');
    expect(result.line).toMatchObject({ newBatch: { batchNumber: 'L-2027', expirationDate: '2028-01-31' }, batchLabel: 'L-2027 (nuevo)' });
    expect(result.line).not.toHaveProperty('mongoIdBatch');

    const wrong = buildPurchaseLine(PRODUCT, { ...input, expirationDate: '2026-11-14', manufactureDate: '2027-01-01' }, '2026-11-14');
    expect(wrong).toEqual({ ok: false, errors: { expirationDate: 'El vencimiento debe ser posterior a hoy.', manufactureDate: 'La fabricación no puede ser posterior al vencimiento.' } });
  });
});
