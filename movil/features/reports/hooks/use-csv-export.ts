import { useCallback, useState } from 'react';
import type { GeneralKpis } from '../report.types';
import { buildKpisCsv, buildSalesCsv, kpisCsvFileName, salesCsvFileName } from '../utils/csv';
import { shareCsvFile, SharingUnavailableError } from '../utils/csv-file';
import { useAsyncAction } from '@/hooks/use-async-action';
import type { Sale } from '@/types/sale.types';
import { notifySuccess } from '@/utils/haptics';

export interface CsvExport {
  exporting: boolean;
  error: string | null;
  clearError: () => void;
  exportSales: (sales: readonly Sale[]) => Promise<void>;
  exportKpis: (kpis: GeneralKpis) => Promise<void>;
}

/** Builds the sales CSV and shares it; an unavailable share sheet becomes a visible message, not a crash. */
export function useCsvExport(): CsvExport {
  const { pending, error, run, clearError } = useAsyncAction();
  const [unavailable, setUnavailable] = useState<string | null>(null);

  const share = useCallback(
    async (fileName: string, content: string) => {
      setUnavailable(null);
      await run(async () => {
        try {
          await shareCsvFile(fileName, content);
        } catch (caught) {
          if (caught instanceof SharingUnavailableError) {
            setUnavailable(caught.message);
            return;
          }
          throw caught;
        }
        notifySuccess();
      });
    },
    [run],
  );

  const exportSales = useCallback(
    (sales: readonly Sale[]) => share(salesCsvFileName(), buildSalesCsv(sales)),
    [share],
  );
  const exportKpis = useCallback((kpis: GeneralKpis) => share(kpisCsvFileName(), buildKpisCsv(kpis)), [share]);

  const dismiss = useCallback(() => {
    setUnavailable(null);
    clearError();
  }, [clearError]);

  return { exporting: pending, error: unavailable ?? error, clearError: dismiss, exportSales, exportKpis };
}
