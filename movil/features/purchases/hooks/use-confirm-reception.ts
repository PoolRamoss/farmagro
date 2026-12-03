import { useCallback } from 'react';
import { useAsyncAction } from '@/hooks/use-async-action';
import { toPurchaseRequest } from '@/services/mappers/transaction.mapper';
import { PurchaseService } from '@/services/purchase.service';
import type { Purchase } from '@/types/purchase.types';
import { confirmAction } from '@/utils/confirm';
import { notifySuccess } from '@/utils/haptics';

/** Confirms that a pending purchase arrived and marks it as paid. */
export function useConfirmReception(onChanged: () => void) {
  const { run, pending, error, clearError } = useAsyncAction();

  const requestConfirmation = useCallback(
    (purchase: Purchase) => {
      confirmAction({
        title: 'Confirmar recepción',
        message: `¿Confirmas que recibiste la orden ${purchase.invoiceNumber}? Se marcará como pagada.`,
        confirmLabel: 'Confirmar',
        onConfirm: () => {
          void run(async () => {
            await PurchaseService.update(purchase.id, toPurchaseRequest(purchase, { status: 'PAID' }));
            notifySuccess();
            onChanged();
          });
        },
      });
    },
    [onChanged, run],
  );

  return { requestConfirmation, pending, error, clearError };
}
