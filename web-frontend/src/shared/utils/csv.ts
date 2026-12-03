import { downloadBlob } from '../api/download';

/** Byte-order mark so spreadsheet apps detect UTF-8. */
const UTF8_BOM = String.fromCharCode(0xfeff);

export type CsvRow = Record<string, string | number | boolean | null | undefined>;

function escapeCell(value: CsvRow[string]): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Serializes rows to CSV using the keys of the first row as columns.
 * `headerLabels` translates column keys into human-readable titles.
 */
export function toCsv(rows: readonly CsvRow[], headerLabels: Record<string, string> = {}): string {
  if (rows.length === 0) return '';
  const columns = Object.keys(rows[0]);
  const lines = rows.map((row) => columns.map((column) => escapeCell(row[column])).join(','));
  return [columns.map((column) => escapeCell(headerLabels[column] ?? column)).join(','), ...lines].join('\n');
}

/** Downloads rows as a UTF-8 CSV file that Excel opens with accents intact. */
export function downloadCsv(rows: readonly CsvRow[], fileName: string, headerLabels: Record<string, string> = {}): void {
  downloadBlob(`${UTF8_BOM}${toCsv(rows, headerLabels)}`, 'text/csv;charset=utf-8', fileName.endsWith('.csv') ? fileName : `${fileName}.csv`);
}
