import { ApiError } from '@/services/api-error';
import {
  EMPTY_PRODUCT_FORM,
  getProductPrice,
  getTotalStock,
  toProduct,
  toProductRequest,
} from '@/services/mappers/product.mapper';
import { validateProductForm } from '@/features/products/utils/product-validation';
import { parseList } from '@/utils/response-guards';

const PRODUCT_RECORD = {
  id: 'PRD001',
  name: 'Glyphosate 480',
  brand: 'Bayer',
  description: 'Systemic herbicide',
  toxicityLevel: 'III',
  requiresLicense: true,
  categories: ['Herbicides'],
  status: true,
  presentations: [
    {
      _id: 'PST001',
      label: 'Jug 1L',
      unit_of_measure: { name: 'Liters', abbreviation: 'L' },
      sale_price: 38,
      current_stock: 110,
      barcode: '7500100001',
      status: true,
      batches: [{ _id: 'LOT001', batch_number: 'LOT-GLY-2401', batch_stock: 110, expiration_date: '2028-01-15T00:00:00', status: true }],
    },
  ],
};

describe('toProduct', () => {
  it('reads snake_case presentations and batches from the API', () => {
    const product = toProduct(PRODUCT_RECORD);

    expect(product).toMatchObject({ id: 'PRD001', toxicityLevel: 'III', requiresLicense: true });
    expect(product?.presentations[0]).toMatchObject({ id: 'PST001', label: 'Jug 1L', unitAbbreviation: 'L', salePrice: 38 });
    expect(product?.presentations[0].batches[0]).toMatchObject({ id: 'LOT001', batchNumber: 'LOT-GLY-2401', stock: 110 });
    expect(product && getProductPrice(product)).toBe(38);
    expect(product && getTotalStock(product)).toBe(110);
  });

  it('ignores unknown toxicity levels instead of trusting them', () => {
    expect(toProduct({ ...PRODUCT_RECORD, toxicityLevel: 'V' })?.toxicityLevel).toBeUndefined();
  });

  it('drops malformed records and rejects a non-list body', () => {
    expect(parseList([PRODUCT_RECORD, { name: 'no id' }, 'garbage'], 'productos', toProduct)).toHaveLength(1);
    expect(() => parseList({ error: 'oops' }, 'productos', toProduct)).toThrow(ApiError);
  });
});

describe('toProductRequest', () => {
  it('sends a positive creation price so the backend can make the standard presentation', () => {
    const request = toProductRequest({ ...EMPTY_PRODUCT_FORM, name: 'New product', brand: 'Brand', price: '38.50' });

    expect(request.price).toBe(38.5);
    expect(request.presentations).toBeUndefined();
  });

  it('keeps the original presentation records on update so untouched fields survive the PUT', () => {
    const product = toProduct(PRODUCT_RECORD);
    if (!product) throw new Error('fixture must parse');

    const request = toProductRequest({ ...EMPTY_PRODUCT_FORM, name: ' Glyphosate ', brand: 'Bayer' }, product);

    expect(request.name).toBe('Glyphosate');
    expect(request.presentations?.[0]).toHaveProperty('barcode', '7500100001');
  });
});

describe('validateProductForm', () => {
  it('requires brand, a long enough description and one category like the backend', () => {
    const errors = validateProductForm({ ...EMPTY_PRODUCT_FORM, name: 'Producto' });

    expect(errors.brand).toBeDefined();
    expect(errors.description).toBeDefined();
    expect(errors.categories).toBeDefined();
    expect(errors.name).toBeUndefined();
  });
});

describe('uploaded product picture', () => {
  it('reads an uploaded picture as a full address and saves it back as the stored path', () => {
    const product = toProduct({ ...PRODUCT_RECORD, imageUrl: '/uploads/products/PRD001-a.png' });

    expect(product?.imageUrl).toMatch(/^https?:\/\/.+\/uploads\/products\/PRD001-a\.png$/);
    const values = { ...EMPTY_PRODUCT_FORM, name: 'Glyphosate 480', imageUrl: product?.imageUrl ?? '' };
    expect(validateProductForm(values).imageUrl).toBeUndefined();
    expect(toProductRequest(values).imageUrl).toBe('/uploads/products/PRD001-a.png');
  });
});
