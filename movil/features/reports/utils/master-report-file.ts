import * as Sharing from 'expo-sharing';
import { SharingUnavailableError } from './csv-file';

/** Web browsers: hands the downloaded report to the browser as a file download. */
export function saveReportInBrowser(data: Blob, fileName: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([data], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

/** Phones: checked before downloading, so a missing share sheet does not waste the download. */
export async function assertSharingAvailable(): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new SharingUnavailableError();
}

/** Phones: opens the share sheet, so the report can be opened, sent by WhatsApp or saved to Files. */
export async function shareReportFile(uri: string, mimeType: string): Promise<void> {
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: 'Compartir reporte' });
}
