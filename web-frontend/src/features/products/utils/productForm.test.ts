import { describe, expect, it } from 'vitest';
import { toProduct } from '../services/productService';
import { toProductFormValues, toProductRequest } from './productForm';

const STORED_PRODUCT = toProduct({
  id: 'PRD002',
  name: 'Cypermethrin 25',
  brand: 'Syngenta',
  sanitaryRegistration: 'SENASA-002',
  description: 'Pyrethroid contact insecticide',
  categories: ['Insecticides'],
  status: true,
  presentations: [{
    _id: 'PST002',
    label: 'Bottle 250mL',
    sale_price: 25,
    current_stock: 80,
    barcode: '7500100002',
    shelf_life_days: 730,
    temp_max_c: 30,
    requires_refrigeration: false,
    created_at: '2026-01-01T00:00:00',
    batches: [{ _id: 'LOT002', batch_stock: 80, expiration_date: '2028-02-01T00:00:00' }],
  }],
});

describe('toProductRequest', () => {
  it('sends the stored presentation back intact and only changes label and price when editing', () => {
    if (!STORED_PRODUCT) throw new Error('fixture must parse');
    const values = { ...toProductFormValues(STORED_PRODUCT), presentationLabel: 'Botella 250 mL', price: '27.5' };

    const request = toProductRequest(values, STORED_PRODUCT);

    expect(request.sanitaryRegistration).toBe('SENASA-002');
    expect(request.presentations).toEqual([{
      _id: 'PST002',
      label: 'Botella 250 mL',
      sale_price: 27.5,
      current_stock: 80,
      barcode: '7500100002',
      shelf_life_days: 730,
      temp_max_c: 30,
      requires_refrigeration: false,
      created_at: '2026-01-01T00:00:00',
      batches: [{ _id: 'LOT002', batch_stock: 80, expiration_date: '2028-02-01T00:00:00' }],
    }]);
  });

  it('omits the registration and presentations when creating without a registration', () => {
    const values = {
      ...toProductFormValues(null),
      name: 'Nuevo herbicida', brand: 'Agro', category: 'Herbicides', price: '10', description: 'Producto de prueba',
    };

    const request = toProductRequest(values, null);

    expect(request.sanitaryRegistration).toBeUndefined();
    expect(request.presentations).toBeUndefined();
  });
});
