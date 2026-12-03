import { useCallback } from 'react';
import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { saleService } from '../../sales/services/saleService';
import type { Sale } from '../../sales/types/sale.types';

const NO_SALES: Sale[] = [];

/**
 * Sales a delivery can be scheduled for (anything not cancelled). Only loads when `enabled`,
 * so editing a delivery or scheduling it from a known sale does not fetch the whole list.
 */
export function useDeliverableSales(enabled: boolean) {
  const loadSales = useCallback(
    async (signal: AbortSignal) => (enabled
      ? (await saleService.getAll(signal)).filter((sale) => sale.status !== TRANSACTION_STATUS.cancelled)
      : NO_SALES),
    [enabled],
  );
  return useAsyncResource(loadSales, NO_SALES);
}
