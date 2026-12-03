import { useCallback } from 'react';
import { useAsyncAction } from '@/hooks/use-async-action';
import { DeliveryService } from '@/services/delivery.service';
import { toDeliveryRequest } from '@/services/mappers/transaction.mapper';
import type { Delivery } from '@/types/delivery.types';
import { confirmAction } from '@/utils/confirm';
import { nowAsBusinessDateTime } from '@/utils/date';
import { notifySuccess } from '@/utils/haptics';

export type DeliveryAction = 'start' | 'complete' | 'cancel';

async function applyAction(delivery: Delivery, action: DeliveryAction): Promise<void> {
  if (action === 'start') {
    await DeliveryService.update(delivery.id, toDeliveryRequest(delivery, { status: 'ON_THE_WAY' }));
  } else if (action === 'complete') {
    await DeliveryService.update(
      delivery.id,
      toDeliveryRequest(delivery, { status: 'DELIVERED', actualDate: nowAsBusinessDateTime() }),
    );
  } else {
    await DeliveryService.cancel(delivery.id);
  }
}

/** Courier status changes; cancelling asks for confirmation first. */
export function useDeliveryActions(onChanged: () => void) {
  const { run, pending, error, clearError } = useAsyncAction();

  const perform = useCallback(
    (delivery: Delivery, action: DeliveryAction) => {
      void run(async () => {
        await applyAction(delivery, action);
        notifySuccess();
        onChanged();
      });
    },
    [onChanged, run],
  );

  const requestAction = useCallback(
    (delivery: Delivery, action: DeliveryAction) => {
      if (action !== 'cancel') {
        perform(delivery, action);
        return;
      }
      confirmAction({
        title: 'Cancelar entrega',
        message: `¿Cancelar la entrega #${delivery.id}?`,
        confirmLabel: 'Cancelar entrega',
        destructive: true,
        onConfirm: () => perform(delivery, action),
      });
    },
    [perform],
  );

  return { requestAction, pending, error, clearError };
}
