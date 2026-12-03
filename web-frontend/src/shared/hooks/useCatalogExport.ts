import { downloadCatalogExport, type CatalogExportResource, type ExportFormat } from '../api/catalogExport';
import { getErrorMessage } from '../api/apiError';
import { RECORD_STATUS_FILTER_LABELS, type RecordStatusFilter } from '../constants/transactionStatus';
import { useAsyncAction } from './useAsyncAction';
import type { NoticeTone } from './useNotice';

const FORMAT_LABELS: Record<ExportFormat, string> = { excel: 'Excel', pdf: 'PDF' };

/** Exports a catalog (Excel/PDF) by record status, one download at a time, reporting the outcome on the page. */
export function useCatalogExport(
  resource: CatalogExportResource,
  fileStem: string,
  notify: (message: string, tone?: NoticeTone) => void,
) {
  const exportAction = useAsyncAction();

  const exportFile = (format: ExportFormat, status: RecordStatusFilter) =>
    exportAction.run(async () => {
      const label = `${FORMAT_LABELS[format]} (${RECORD_STATUS_FILTER_LABELS[status].toLowerCase()})`;
      try {
        await downloadCatalogExport(resource, format, status, fileStem);
        notify(`Archivo ${label} descargado.`);
      } catch (error) {
        notify(`No se pudo exportar el archivo ${label}. ${getErrorMessage(error)}`.trim(), 'error');
      }
    });

  return { exportFile, isExporting: exportAction.isPending };
}
