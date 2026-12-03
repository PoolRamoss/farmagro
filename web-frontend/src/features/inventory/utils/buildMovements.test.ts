import { describe, expect, it } from 'vitest';
import type { Purchase } from '../../purchases/types/purchase.types';
import type { Sale } from '../../sales/types/sale.types';
import { buildInventoryMovements } from './buildMovements';

function purchase(idPurchase: number, status: Purchase['status']): Purchase {
  return {
    idPurchase, purchaseDate: `2026-11-1${idPurchase}T09:00:00`, invoiceNumber: `F001-${idPurchase}`,
    subtotal: 100, igv: 18, total: 118, status, mongoIdSupplier: 'SUP001', mongoIdUser: 'PER004',
    details: [{ idPurchaseDetails: idPurchase, quantity: 5, unitPrice: 20, subtotal: 100,
      mongoIdProduct: 'PRD001', mongoIdPresentation: 'PST001', mongoIdBatch: 'LOT001' }],
  };
}

function sale(idSale: number, status: Sale['status']): Sale {
  return {
    idSale, saleDate: `2026-11-1${idSale}T12:00:00`, invoiceNumber: `B001-${idSale}`, subtotal: 38, discount: 0,
    igv: 6.84, total: 44.84, status, mongoIdCustomer: 'PER006', mongoIdUser: 'PER002',
    details: [{ idSaleDetail: idSale, quantity: 1, unitPrice: 38, itemDiscount: 0, subtotal: 38,
      mongoIdProduct: 'PRD001', mongoIdPresentation: 'PST001', mongoIdBatch: 'LOT001' }],
  };
}

describe('buildInventoryMovements', () => {
  it('counts only received purchases and non-cancelled sales, newest first', () => {
    const movements = buildInventoryMovements(
      [purchase(1, 'PAID'), purchase(2, 'PENDING'), purchase(3, 'CANCELLED')],
      [sale(4, 'PAID'), sale(5, 'CANCELLED'), sale(6, 'PENDING')],
      [{ id: 'PRD001', name: 'Glyphosate 480', brand: 'Bayer', description: '', categories: [], presentations: [], status: true }],
    );

    expect(movements.map((movement) => movement.id)).toEqual(['OUT-6-6', 'OUT-4-4', 'IN-1-1']);
    expect(movements[2]).toMatchObject({ type: 'INBOUND', quantity: 5, productName: 'Glyphosate 480', reference: 'Compra F001-1' });
  });
});
