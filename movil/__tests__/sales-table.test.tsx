import React from 'react';
import { SalesTableHeader, SalesTableRow } from '@/features/reports/components/sales-table';
import type { Sale } from '@/types/sale.types';
import { isHostText, render, textsOf } from './support/render';

// Window size seen by useWindowDimensions(); each test sets the screen it simulates.
const mockWindow = { width: 360, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: mockWindow.width, height: 800, scale: 2, fontScale: mockWindow.fontScale }),
}));

const SALE: Sale = {
  id: 7,
  saleDate: '2026-11-29T10:30:00',
  invoiceNumber: 'F001-00012345',
  paymentMethod: 'Transfer',
  salesChannel: 'Phone',
  subtotal: 1000,
  discount: 0,
  igv: 180,
  total: 1180,
  status: 'PENDING',
  customerId: 'PER001',
  sellerId: 'PER002',
  details: [],
};

/** Host Text nodes limited to one line, i.e. the ones that would cut a long value. */
function oneLineTexts(tree: Awaited<ReturnType<typeof render>>) {
  return tree.root.findAll((node) => isHostText(node) && node.props.numberOfLines === 1);
}

describe('sales table on different screen sizes (rendered)', () => {
  it.each([
    { screen: 'a 360 dp phone', width: 360, fontScale: 1 },
    { screen: 'a landscape phone with a 150 % system font', width: 800, fontScale: 1.5 },
  ])('$screen draws each sale as a card whose text wraps, without the column header', async ({ width, fontScale }) => {
    Object.assign(mockWindow, { width, fontScale });
    const header = await render(<SalesTableHeader />);
    const row = await render(<SalesTableRow sale={SALE} striped={false} />);
    const texts = textsOf(row);

    expect(header.toJSON()).toBeNull();
    expect(oneLineTexts(row)).toHaveLength(0);
    expect(texts).toContain(SALE.invoiceNumber);
    expect(texts.join('')).toContain('Pago: Transferencia · Canal: Teléfono');
  });

  it('a desktop browser draws the six one-line columns under their header', async () => {
    Object.assign(mockWindow, { width: 1280, fontScale: 1 });
    const header = await render(<SalesTableHeader />);
    const row = await render(<SalesTableRow sale={SALE} striped={false} />);

    expect(textsOf(header)).toEqual(['Factura', 'Fecha', 'Total', 'Estado', 'Pago', 'Canal']);
    expect(oneLineTexts(row)).toHaveLength(6);
  });

  it('keeps the same spoken summary of the sale in both layouts', async () => {
    const labelAt = async (width: number) => {
      Object.assign(mockWindow, { width, fontScale: 1 });
      const row = await render(<SalesTableRow sale={SALE} striped={false} />);
      return row.root.findAll((node) => typeof node.props.accessibilityLabel === 'string')[0].props.accessibilityLabel;
    };
    expect(await labelAt(360)).toBe(await labelAt(1280));
  });
});
