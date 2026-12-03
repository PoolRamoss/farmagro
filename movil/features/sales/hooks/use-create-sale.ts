import { useCallback } from 'react';
import { useAsyncAction } from '@/hooks/use-async-action';
import { SaleService } from '@/services/sale.service';
import { useSalesFeedStore } from '@/store/sales-feed.store';
import type { Person } from '@/types/person.types';
import type { Sale } from '@/types/sale.types';
import { notifySuccess } from '@/utils/haptics';
import { toSaleRequest, type SaleDraft } from '../utils/sale-draft';

/** Registers a validated sale draft; resolves to the created sale, or null when the request failed. */
export function useCreateSale() {
  const { run, pending, error, clearError } = useAsyncAction();
  const invalidateSales = useSalesFeedStore((state) => state.invalidateSales);

  const createSale = useCallback(
    async (draft: SaleDraft & { customer: Person }): Promise<Sale | null> => {
      let created: Sale | null = null;
      await run(async () => {
        created = await SaleService.create(toSaleRequest(draft));
        invalidateSales();
        notifySuccess();
      });
      return created;
    },
    [invalidateSales, run],
  );

  return { createSale, pending, error, clearError };
}
