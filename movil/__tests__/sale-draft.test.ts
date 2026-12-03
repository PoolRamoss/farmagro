import {
  addToCart,
  calculateDraftTotals,
  changeQuantity,
  isSellable,
  removeLine,
  toSaleRequest,
  validateSaleDraft,
  type SaleDraft,
} from '@/features/sales/utils/sale-draft';
import type { Person } from '@/types/person.types';
import type { Presentation, Product } from '@/types/product.types';


const PRESENTATION: Presentation = {
  id: 'PST001',
  label: 'Jug 1L',
  salePrice: 50,
  currentStock: 10,
  active: true,
  batches: [{ id: 'LOT001', batchNumber: 'L-1', stock: 10, active: true }],
};

const PRODUCT: Product = {
  id: 'PRD001',
  name: 'Glyphosate',
  requiresLicense: false,
  categories: [],
  active: true,
  presentations: [PRESENTATION],
  presentationRecords: [],
};

const CUSTOMER: Person = {
  id: 'PER010',
  documentType: 'RUC',
  documentNumber: '20123456789',
  firstNames: 'Agro',
  lastNames: 'SAC',
  phone: '987654321',
  email: 'agro@sac.pe',
  role: 'CLIENT',
  active: true,
};

function draftWith(overrides: Partial<SaleDraft>): SaleDraft {
  return {
    lines: addToCart([], PRODUCT, PRESENTATION),
    customer: CUSTOMER,
    saleDate: '2020-01-01',
    sellerId: 'PER002',
    paymentMethod: 'Cash',
    salesChannel: 'Store',
    discount: '',
    notes: '',
    ...overrides,
  };
}

describe('cart', () => {
  it('merges repeated presentations and never drops below one unit', () => {
    let lines = addToCart([], PRODUCT, PRESENTATION);
    lines = addToCart(lines, PRODUCT, PRESENTATION);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(2);

    lines = changeQuantity(lines, 'PST001', -5);
    expect(lines[0].quantity).toBe(1);
    expect(removeLine(lines, 'PST001')).toEqual([]);
  });

  it('never lets a line exceed the available presentation or batch stock', () => {
    let lines = addToCart([], PRODUCT, PRESENTATION);
    for (let index = 0; index < 20; index += 1) lines = changeQuantity(lines, 'PST001', 1);
    expect(lines[0]).toMatchObject({ quantity: 10, availableStock: 10 });
  });

  it('refuses presentations without an active batch', () => {
    const withoutBatch = { ...PRESENTATION, batches: [] };
    expect(isSellable(withoutBatch)).toBe(false);
    expect(addToCart([], PRODUCT, withoutBatch)).toEqual([]);
  });

  it('refuses an active batch whose stock is zero', () => {
    const withoutStock = { ...PRESENTATION, currentStock: 0, batches: [{ ...PRESENTATION.batches[0], stock: 0 }] };
    expect(isSellable(withoutStock)).toBe(false);
    expect(addToCart([], PRODUCT, withoutStock)).toEqual([]);
  });
});

describe('totals', () => {
  it('applies 18% IGV over the subtotal minus the discount', () => {
    const lines = changeQuantity(addToCart([], PRODUCT, PRESENTATION), 'PST001', 1);
    expect(calculateDraftTotals({ lines, discount: '10' })).toEqual({ subtotal: 100, discount: 10, igv: 16.2, total: 106.2 });
  });
});

describe('validateSaleDraft', () => {
  it('reports every missing piece before calling the API', () => {
    const errors = validateSaleDraft(draftWith({ lines: [], customer: null, sellerId: '' }));
    expect(errors).toMatchObject({ lines: expect.any(String), customer: expect.any(String), seller: expect.any(String) });
  });

  it('rejects missing, malformed, impossible and future sale dates', () => {
    expect(validateSaleDraft(draftWith({ saleDate: '' })).saleDate).toBeDefined();
    expect(validateSaleDraft(draftWith({ saleDate: '18/11/2026' })).saleDate).toBeDefined();
    expect(validateSaleDraft(draftWith({ saleDate: '2026-02-31' })).saleDate).toBeDefined();
    expect(validateSaleDraft(draftWith({ saleDate: '2999-01-01' })).saleDate).toBeDefined();
    expect(validateSaleDraft(draftWith({ saleDate: '2020-01-01' })).saleDate).toBeUndefined();
  });

  it('rejects stale or invalid line quantities before submitting', () => {
    const [line] = addToCart([], PRODUCT, PRESENTATION);
    expect(validateSaleDraft(draftWith({ lines: [{ ...line, quantity: 0 }] })).lines).toBeDefined();
    expect(validateSaleDraft(draftWith({ lines: [{ ...line, quantity: 1.5 }] })).lines).toBeDefined();
    expect(validateSaleDraft(draftWith({ lines: [{ ...line, quantity: line.availableStock + 1 }] })).lines).toBeDefined();
    expect(validateSaleDraft(draftWith({ lines: [{ ...line, availableStock: 0 }] })).lines).toBeDefined();
    expect(validateSaleDraft(draftWith({ lines: [{ ...line, unitPrice: 0 }] })).lines).toBeDefined();
    expect(validateSaleDraft(draftWith({})).lines).toBeUndefined();
  });

  it('rejects negative or excessive discounts', () => {
    expect(validateSaleDraft(draftWith({ discount: '-1' })).discount).toBeDefined();
    expect(validateSaleDraft(draftWith({ discount: '50' })).discount).toBeDefined();
    expect(validateSaleDraft(draftWith({ discount: '5' })).discount).toBeUndefined();
  });
});

describe('toSaleRequest', () => {
  it('builds a payload the backend accepts', () => {
    const request = toSaleRequest({ ...draftWith({}), customer: CUSTOMER });

    expect(request.invoiceNumber).toBeUndefined(); // the backend assigns the F001/B001 correlative
    expect(request).toMatchObject({ voucherType: 'INVOICE', status: 'PENDING', mongoIdCustomer: 'PER010', mongoIdUser: 'PER002' });
    expect(request.details[0]).toMatchObject({ mongoIdPresentation: 'PST001', quantity: 1, subtotal: 50 });
    expect(request.details[0]).not.toHaveProperty('mongoIdBatch'); // assigned by the backend (FEFO)
    expect(request.saleDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  it('keeps the selected business day in the payload', () => {
    const request = toSaleRequest({ ...draftWith({ saleDate: '2020-01-01' }), customer: CUSTOMER });
    expect(request.saleDate).toMatch(/^2020-01-01T\d{2}:\d{2}:\d{2}$/);
  });

  it('requests a receipt for individuals', () => {
    expect(toSaleRequest({ ...draftWith({}), customer: { ...CUSTOMER, documentType: 'DNI' } }).voucherType).toBe('RECEIPT');
  });

  it('allocates a global discount to item discounts as required by the backend', () => {
    const secondPresentation: Presentation = {
      ...PRESENTATION,
      id: 'PST002',
      label: 'Bottle 500ml',
      salePrice: 25,
    };
    const lines = [...addToCart([], PRODUCT, PRESENTATION), ...addToCart([], PRODUCT, secondPresentation)];
    const request = toSaleRequest({ ...draftWith({ lines, discount: '10' }), customer: CUSTOMER });

    expect(request.details.map((detail) => detail.itemDiscount)).toEqual([6.67, 3.33]);
    expect(request.details.reduce((sum, detail) => sum + detail.itemDiscount, 0)).toBe(request.discount);
    expect(request.details.map((detail) => detail.subtotal)).toEqual([43.33, 21.67]);
  });
});

describe('sellable batches', () => {
  it('ignores expired batches and caps a line at the largest sellable batch', () => {
    const presentation: Presentation = {
      ...PRESENTATION,
      currentStock: 30,
      batches: [
        { id: 'LOT010', batchNumber: 'OLD', stock: 20, active: true, expirationDate: '2020-01-01T00:00:00' },
        { id: 'LOT011', batchNumber: 'NEW', stock: 8, active: true, expirationDate: '2099-01-01T00:00:00' },
      ],
    };
    const [line] = addToCart([], PRODUCT, presentation);
    expect(line.availableStock).toBe(8);
    expect(isSellable({ ...presentation, batches: [presentation.batches[0]] })).toBe(false);
  });
});
