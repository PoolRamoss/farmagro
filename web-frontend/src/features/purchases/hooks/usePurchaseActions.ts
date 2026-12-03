import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { useMutationFeedback } from '../../../shared/hooks/useMutationFeedback';
import type { NoticeTone } from '../../../shared/hooks/useNotice';
import { confirmChange } from '../../../shared/utils/confirmation';
import { purchaseService } from '../services/purchaseService';
import type { Purchase, PurchaseRequest } from '../types/purchase.types';

interface PurchaseActionsOptions {
  notify: (message: string, tone?: NoticeTone) => void;
  onChanged: () => void;
  confirm?: (message: string) => boolean;
}

/** Purchase write operations, each one reporting success or failure on the page. */
export function usePurchaseActions({
  notify,
  onChanged,
  confirm = (message) => window.confirm(message),
}: PurchaseActionsOptions) {
  const runMutation = useMutationFeedback(notify, onChanged);

  const create = (request: PurchaseRequest) =>
    runMutation(
      () => purchaseService.create(request),
      { success: `Compra ${request.invoiceNumber} registrada correctamente.`, failure: 'No se pudo registrar la compra.' },
      { rethrow: true },
    );

  const update = (purchase: Purchase, request: PurchaseRequest) =>
    runMutation(
      () => purchaseService.update(purchase.idPurchase, request),
      {
        success: request.status === TRANSACTION_STATUS.paid && purchase.status === TRANSACTION_STATUS.pending
          ? `Recepción de la compra ${request.invoiceNumber} confirmada.`
          : `Compra ${request.invoiceNumber} actualizada.`,
        failure: 'No se pudo actualizar la compra.',
      },
      { rethrow: true },
    );

  const cancel = async (purchase: Purchase) => {
    const question = `¿Anular la compra ${purchase.invoiceNumber}?`;
    if (!confirmChange(confirm, notify, question, `la compra ${purchase.invoiceNumber}`)) return;
    await runMutation(() => purchaseService.cancel(purchase.idPurchase), {
      success: `Compra ${purchase.invoiceNumber} anulada.`,
      failure: 'No se pudo anular la compra.',
    });
  };

  const restore = (purchase: Purchase) =>
    runMutation(() => purchaseService.restore(purchase.idPurchase), {
      success: `Compra ${purchase.invoiceNumber} restaurada.`,
      failure: 'No se pudo restaurar la compra.',
    });

  return { create, update, cancel, restore };
}
