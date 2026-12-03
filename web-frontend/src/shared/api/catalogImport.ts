import type { CatalogExportResource } from './catalogExport';
import { downloadBlob, MIME_TYPES } from './download';
import { httpClient } from './httpClient';
import { expectRecord, readNumber, readStringArray } from './responseGuards';

/** Catalog masters whose backend accepts `POST /{resource}/import` and serves `/{resource}/template/excel`. */
export type CatalogImportResource = CatalogExportResource;

/** Mirrors `ImportResultDTO`, the same answer for every catalog. */
export interface ImportResult {
  totalRows: number;
  importedCount: number;
  errorCount: number;
  errors: string[];
}

function toImportResult(data: unknown): ImportResult {
  const record = expectRecord(data, 'catalogImport');
  return {
    totalRows: readNumber(record, 'totalRows'),
    importedCount: readNumber(record, 'importedCount'),
    errorCount: readNumber(record, 'errorCount'),
    errors: readStringArray(record, 'errors'),
  };
}

/** Uploads an Excel (.xlsx/.xls) or CSV file; the backend reports imported rows and per-row errors. */
export async function importCatalogFile(resource: CatalogImportResource, file: File): Promise<ImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await httpClient.post<unknown>(`/${resource}/import`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return toImportResult(response.data);
}

/** Downloads the Excel template with the columns the import expects and sample rows. */
export async function downloadCatalogTemplate(resource: CatalogImportResource, fileName: string): Promise<void> {
  const response = await httpClient.get<BlobPart>(`/${resource}/template/excel`, { responseType: 'blob' });
  downloadBlob(response.data, MIME_TYPES.excel, fileName);
}
