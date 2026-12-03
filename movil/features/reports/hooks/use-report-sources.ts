import { useCallback } from 'react';
import { NO_FAILURES, type ReportSources } from '../report.types';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { DeliveryService } from '@/services/delivery.service';
import { PersonService } from '@/services/person.service';
import { ProductService } from '@/services/product.service';
import { SaleService } from '@/services/sale.service';

const EMPTY_SOURCES: ReportSources = { sales: [], deliveries: [], persons: [], products: [], failed: NO_FAILURES, failedSections: [] };

function valueOr<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === 'fulfilled' ? result.value : fallback;
}

/** Loads every report source in parallel; one failing source is reported instead of blanking the report. */
export function useReportSources(): FetchState<ReportSources> {
  const fetcher = useCallback(async (signal: AbortSignal): Promise<ReportSources> => {
    const [sales, deliveries, persons, products] = await Promise.allSettled([
      SaleService.list(signal),
      DeliveryService.list(signal),
      PersonService.list({ status: 'all' }, signal),
      ProductService.list('all', signal),
    ]);
    const failed = {
      sales: sales.status === 'rejected',
      deliveries: deliveries.status === 'rejected',
      persons: persons.status === 'rejected',
      products: products.status === 'rejected',
    };
    const failedSections = [
      sales.status === 'rejected' ? 'ventas' : null,
      deliveries.status === 'rejected' ? 'entregas' : null,
      persons.status === 'rejected' ? 'personas' : null,
      products.status === 'rejected' ? 'productos' : null,
    ].filter((section): section is string => section !== null);
    return {
      sales: valueOr(sales, []),
      deliveries: valueOr(deliveries, []),
      persons: valueOr(persons, []),
      products: valueOr(products, []),
      failed,
      failedSections,
    };
  }, []);
  return useFetch(fetcher, EMPTY_SOURCES);
}
