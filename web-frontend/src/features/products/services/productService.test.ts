import { describe, expect, it } from 'vitest';
import { toProduct } from './productService';

const STORED_PRODUCT = {
  id: 'PRD002',
  name: 'Cypermethrin 25',
  brand: 'Syngenta',
  description: 'Pyrethroid contact insecticide',
  toxicityLevel: 'II',
  requiresLicense: true,
  categories: ['Insecticides'],
  presentations: [
    { _id: 'PST002', label: 'Bottle 250mL', sale_price: 25, current_stock: 80, batches: [] },
    'not a presentation',
  ],
};

describe('toProduct', () => {
  it('reads the product fields, its toxicity level and only the well-formed presentations', () => {
    const product = toProduct(STORED_PRODUCT);

    expect(product).toMatchObject({
      id: 'PRD002',
      name: 'Cypermethrin 25',
      toxicityLevel: 'II',
      requiresLicense: true,
      categories: ['Insecticides'],
      status: true,
    });
    expect(product?.presentations).toHaveLength(1);
    expect(product?.presentations[0]).toMatchObject({ _id: 'PST002', sale_price: 25, current_stock: 80 });
  });

  it('leaves out a toxicity level outside the I to IV scale', () => {
    expect(toProduct({ ...STORED_PRODUCT, toxicityLevel: 'V' })?.toxicityLevel).toBeUndefined();
    expect(toProduct({ ...STORED_PRODUCT, toxicityLevel: 2 })?.toxicityLevel).toBeUndefined();
  });

  it('discards an entry without id or name', () => {
    expect(toProduct({ ...STORED_PRODUCT, id: '' })).toBeNull();
    expect(toProduct({ ...STORED_PRODUCT, name: undefined })).toBeNull();
    expect(toProduct('PRD002')).toBeNull();
  });
});
