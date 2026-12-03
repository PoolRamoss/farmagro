import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { CSV_MIME_TYPE } from './csv';

export const SHARING_UNAVAILABLE_MESSAGE = 'Compartir archivos no está disponible en este dispositivo.';

export class SharingUnavailableError extends Error {
  constructor() {
    super(SHARING_UNAVAILABLE_MESSAGE);
    this.name = 'SharingUnavailableError';
  }
}

/** Downloads CSV in web browsers; on native, writes it to cache and opens the share sheet. */
export async function shareCsvFile(fileName: string, content: string): Promise<void> {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: `${CSV_MIME_TYPE};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    return;
  }

  if (!(await Sharing.isAvailableAsync())) throw new SharingUnavailableError();
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType: CSV_MIME_TYPE, dialogTitle: 'Compartir reporte de ventas' });
}
