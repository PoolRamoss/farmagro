import { describe, expect, it } from 'vitest';
import { PRODUCT_IMAGE_MAX_BYTES, validateProductImage } from './productImage';

const file = (type: string, size: number) => new File([new Uint8Array(size)], 'foto', { type });

describe('validateProductImage', () => {
  it('accepts JPG, PNG and WebP up to 2 MB', () => {
    expect(validateProductImage(file('image/jpeg', 10))).toBeNull();
    expect(validateProductImage(file('image/png', 10))).toBeNull();
    expect(validateProductImage(file('image/webp', PRODUCT_IMAGE_MAX_BYTES))).toBeNull();
  });

  it('rejects other formats, oversized files and empty files with a reason', () => {
    expect(validateProductImage(file('image/gif', 10))).toBe('La imagen debe ser JPG, PNG o WebP.');
    expect(validateProductImage(file('application/pdf', 10))).toBe('La imagen debe ser JPG, PNG o WebP.');
    expect(validateProductImage(file('image/png', PRODUCT_IMAGE_MAX_BYTES + 1))).toBe('La imagen no puede superar los 2 MB.');
    expect(validateProductImage(file('image/png', 0))).toBe('El archivo de la imagen está vacío.');
  });
});
