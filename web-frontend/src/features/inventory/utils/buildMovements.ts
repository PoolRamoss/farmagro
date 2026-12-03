import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { parseApiDate } from '../../../shared/utils/date';
import type { Product } from '../../products/types/product.types';
import type { Purchase } from '../../purchases/types/purchase.types';
import type { Sale } from '../../sales/types/sale.types';
import type { InventoryMovement } from '../types/inventory.types';

function timestamp(value: string | undefined): number {
  return parseApiDate(value)?.getTime() ?? 0;
}

/**
 * The backend exposes no movements endpoint, so the ledger is consolidated from
 * real transactions: received purchases (PAID) are inbound stock and sale lines
 * outbound. Pending purchases (ordered, not received) and cancelled transactions
 * are excluded because they did not move stock.
 */
export function buildInventoryMovements(
  purchases: readonly Purchase[],
  sales: readonly Sale[],
  products: readonly Product[],
): InventoryMovement[] {
  const productNames = new Map(products.map((product) => [product.id, product.name]));
  const nameOf = (productId: string) => productNames.get(productId) ?? productId;

  const inbound = purchases
    .filter((purchase) => purchase.status === TRANSACTION_STATUS.paid)
    .flatMap((purchase) =>
      purchase.details.map((detail, lineNumber): InventoryMovement => ({
        id: `IN-${purchase.idPurchase}-${detail.idPurchaseDetails ?? lineNumber}`,
        type: 'INBOUND',
        productId: detail.mongoIdProduct,
        productName: nameOf(detail.mongoIdProduct),
        presentationId: detail.mongoIdPresentation,
        batchId: detail.mongoIdBatch,
        quantity: detail.quantity,
        unitCost: detail.unitPrice,
        userId: purchase.mongoIdUser,
        reference: `Compra ${purchase.invoiceNumber}`,
        notes: purchase.notes,
        occurredAt: purchase.purchaseDate,
      })),
    );

  const outbound = sales
    .filter((sale) => sale.status !== TRANSACTION_STATUS.cancelled)
    .flatMap((sale) =>
      sale.details.map((detail, lineNumber): InventoryMovement => ({
        id: `OUT-${sale.idSale}-${detail.idSaleDetail ?? lineNumber}`,
        type: 'OUTBOUND',
        productId: detail.mongoIdProduct,
        productName: nameOf(detail.mongoIdProduct),
        presentationId: detail.mongoIdPresentation,
        batchId: detail.mongoIdBatch,
        quantity: detail.quantity,
        unitCost: detail.unitPrice,
        userId: sale.mongoIdUser,
        reference: `Venta ${sale.invoiceNumber}`,
        notes: sale.notes,
        occurredAt: sale.saleDate,
      })),
    );

  return [...inbound, ...outbound].sort((a, b) => timestamp(b.occurredAt) - timestamp(a.occurredAt));
}
