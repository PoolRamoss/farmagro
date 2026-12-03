import { useCallback } from 'react';
import { useAsyncAction } from '@/hooks/use-async-action';
import { SaleService } from '@/services/sale.service';
import type { Sale } from '@/types/sale.types';
import { confirmAction } from '@/utils/confirm';

export type SaleAction = 'pay' | 'cancel';

const ACTION_COPY: Record<SaleAction, { title: string; confirmLabel: string }> = {
  pay: { title: 'Marcar como pagada', confirmLabel: 'Marcar pagada' },
  cancel: { title: 'Anular venta', confirmLabel: 'Anular' },
};

/** Pays or cancels a pending sale after confirmation, then calls `onChanged` to reload. */
export function useSaleActions(onChanged: () => void) {
  const { run, pending, error, clearError } = useAsyncAction();

  const requestAction = useCallback(
    (sale: Sale, action: SaleAction) => {
      const copy = ACTION_COPY[action];
      confirmAction({
        title: copy.title,
        message: `¿Confirmas la operación para la venta ${sale.invoiceNumber}?`,
        confirmLabel: copy.confirmLabel,
        destructive: action === 'cancel',
        onConfirm: () => {
          void run(async () => {
            await (action === 'pay' ? SaleService.pay(sale.id) : SaleService.cancel(sale.id));
            onChanged();
          });
        },
      });
    },
    [onChanged, run],
  );

  return { requestAction, pending, error, clearError };
}
