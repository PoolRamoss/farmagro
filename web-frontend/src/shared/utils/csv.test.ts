import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('translates column keys and escapes separators and quotes', () => {
    const csv = toCsv(
      [{ product: 'Glifosato, 1L', units: 30 }, { product: 'Dosis "plus"', units: null }],
      { product: 'Producto', units: 'Unidades' },
    );
    expect(csv).toBe('Producto,Unidades\n"Glifosato, 1L",30\n"Dosis ""plus""",');
  });
});
