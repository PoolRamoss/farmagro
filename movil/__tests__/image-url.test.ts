import { resolveImageUrl, toStoredImageUrl } from '@/utils/image-url';

const ORIGIN = 'http://192.168.1.20:3000';

describe('product picture urls', () => {
  it('completes an uploaded picture with the API origin and leaves other urls alone', () => {
    expect(resolveImageUrl('/uploads/products/PRD001-a.png', ORIGIN)).toBe(`${ORIGIN}/uploads/products/PRD001-a.png`);
    expect(resolveImageUrl('https://cdn.ejemplo.pe/foto.jpg', ORIGIN)).toBe('https://cdn.ejemplo.pe/foto.jpg');
    expect(resolveImageUrl(undefined, ORIGIN)).toBeUndefined();
    expect(resolveImageUrl('', ORIGIN)).toBe('');
  });

  it('turns the picture back into its stored form so saving does not tie the data to a host', () => {
    const resolved = resolveImageUrl('/uploads/products/PRD001-a.png', ORIGIN);

    expect(toStoredImageUrl(resolved, ORIGIN)).toBe('/uploads/products/PRD001-a.png');
    expect(toStoredImageUrl('https://cdn.ejemplo.pe/foto.jpg', ORIGIN)).toBe('https://cdn.ejemplo.pe/foto.jpg');
    expect(toStoredImageUrl(`${ORIGIN}/otra-ruta/foto.png`, ORIGIN)).toBe(`${ORIGIN}/otra-ruta/foto.png`);
    expect(toStoredImageUrl(undefined, ORIGIN)).toBeUndefined();
  });
});
