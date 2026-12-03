import type { RecordStatusFilter } from '../constants/transactionStatus';
import { todayBusinessDateKey } from '../utils/date';
import { downloadBlob, MIME_TYPES } from './download';
import { httpClient } from './httpClient';

/** Catalog masters whose backend exposes `/export/{excel|pdf}?status=`. */
export type CatalogExportResource = 'persons' | 'products' | 'suppliers';
export type ExportFormat = 'excel' | 'pdf';

const FILE_EXTENSIONS: Record<ExportFormat, string> = { excel: 'xlsx', pdf: 'pdf' };

const STATUS_FILE_SUFFIX: Record<RecordStatusFilter, string> = {
  all: 'todos',
  active: 'activos',
  inactive: 'inactivos',
};

/**
 * Downloads the Excel or PDF export of a catalog filtered by record status.
 * The backend accepts `active`, `inactive` or `all` (case-insensitive).
 */
export async function downloadCatalogExport(
  resource: CatalogExportResource,
  format: ExportFormat,
  status: RecordStatusFilter,
  fileStem: string,
): Promise<void> {
  const response = await httpClient.get<BlobPart>(`/${resource}/export/${format}`, {
    params: { status },
    responseType: 'blob',
  });
  const fileName = `${fileStem}_${STATUS_FILE_SUFFIX[status]}_${todayBusinessDateKey()}.${FILE_EXTENSIONS[format]}`;
  downloadBlob(response.data, MIME_TYPES[format], fileName);
}
