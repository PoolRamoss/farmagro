import { useMutationFeedback } from '../../../shared/hooks/useMutationFeedback';
import type { NoticeTone } from '../../../shared/hooks/useNotice';
import { confirmChange } from '../../../shared/utils/confirmation';
import { DELIVERY_STATUS_CONFIG } from '../constants/deliveryOptions';
import { deliveryService } from '../services/deliveryService';
import type { Delivery, DeliveryRequest, DeliveryStatus } from '../types/delivery.types';

interface DeliveryActionsOptions {
  notify: (message: string, tone?: NoticeTone) => void;
  onChanged: () => void;
  confirm?: (message: string) => boolean;
}

/** Delivery status changes, each one reporting success or failure on the page. */
export function useDeliveryActions({
  notify,
  onChanged,
  confirm = (message) => window.confirm(message),
}: DeliveryActionsOptions) {
  const runMutation = useMutationFeedback(notify, onChanged);

  const advance = (delivery: Delivery, status: DeliveryStatus) =>
    runMutation(() => deliveryService.advance(delivery, status), {
      success: `Entrega ${delivery.reference} marcada como ${DELIVERY_STATUS_CONFIG[status].label.toLowerCase()}.`,
      failure: 'No se pudo actualizar el estado de la entrega.',
    });

  const create = (request: DeliveryRequest) =>
    runMutation(
      () => deliveryService.create(request),
      { success: `Entrega para la venta #${request.saleId} programada.`, failure: 'No se pudo programar la entrega.' },
      { rethrow: true },
    );

  const update = (delivery: Delivery, request: DeliveryRequest) =>
    runMutation(
      () => deliveryService.update(delivery.idDelivery, request),
      { success: `Entrega ${request.reference} actualizada.`, failure: 'No se pudo actualizar la entrega.' },
      { rethrow: true },
    );

  const cancel = async (delivery: Delivery) => {
    const question = `¿Anular la entrega ${delivery.reference}?`;
    if (!confirmChange(confirm, notify, question, `la entrega ${delivery.reference}`)) return;
    await runMutation(() => deliveryService.cancel(delivery.idDelivery), {
      success: `Entrega ${delivery.reference} anulada.`,
      failure: 'No se pudo anular la entrega.',
    });
  };

  const restore = (delivery: Delivery) =>
    runMutation(() => deliveryService.restore(delivery.idDelivery), {
      success: `Entrega ${delivery.reference} restaurada.`,
      failure: 'No se pudo restaurar la entrega.',
    });

  return { advance, create, update, cancel, restore };
}
