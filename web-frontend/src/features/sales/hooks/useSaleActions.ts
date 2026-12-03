import { useMutationFeedback } from '../../../shared/hooks/useMutationFeedback';
import type { NoticeTone } from '../../../shared/hooks/useNotice';
import { confirmChange } from '../../../shared/utils/confirmation';
import { saleService } from '../services/saleService';
import type { Sale, SaleRequest } from '../types/sale.types';

interface SaleActionsOptions {
  notify: (message: string, tone?: NoticeTone) => void;
  onChanged: () => void;
  confirm?: (message: string) => boolean;
}

/** Sale write operations, each one reporting success or failure on the page. */
export function useSaleActions({ notify, onChanged, confirm = (message) => window.confirm(message) }: SaleActionsOptions) {
  const runMutation = useMutationFeedback(notify, onChanged);

  const create = (request: SaleRequest) => {
    let invoiceNumber = '';
    return runMutation(
      () => saleService.create(request).then((sale) => {
        invoiceNumber = sale.invoiceNumber;
      }),
      { success: () => `Venta ${invoiceNumber} registrada correctamente.`, failure: 'No se pudo registrar la venta.' },
      { rethrow: true },
    );
  };

  const update = (sale: Sale, request: SaleRequest) =>
    runMutation(
      () => saleService.update(sale.idSale, request),
      { success: `Venta ${sale.invoiceNumber} actualizada.`, failure: 'No se pudo actualizar la venta.' },
      { rethrow: true },
    );

  const pay = (sale: Sale) =>
    runMutation(() => saleService.pay(sale.idSale), {
      success: `Venta ${sale.invoiceNumber} marcada como pagada.`,
      failure: 'No se pudo marcar la venta como pagada.',
    });

  const cancel = async (sale: Sale) => {
    if (!confirmChange(confirm, notify, `¿Anular la venta ${sale.invoiceNumber}?`, `la venta ${sale.invoiceNumber}`)) return;
    await runMutation(() => saleService.cancel(sale.idSale), {
      success: `Venta ${sale.invoiceNumber} anulada.`,
      failure: 'No se pudo anular la venta.',
    });
  };

  const restore = (sale: Sale) =>
    runMutation(() => saleService.restore(sale.idSale), {
      success: `Venta ${sale.invoiceNumber} restaurada.`,
      failure: 'No se pudo restaurar la venta.',
    });

  return { create, update, pay, cancel, restore };
}
