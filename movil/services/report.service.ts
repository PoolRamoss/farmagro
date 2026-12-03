import { File, Paths } from 'expo-file-system';
import { BASE_URL } from '@/constants/config';
import { httpClient } from './http-client';

export const REPORT_DOWNLOAD_FAILED_MESSAGE = 'No se pudo descargar el reporte. Revisa tu conexión e inténtalo de nuevo.';

/** Downloads of the PDF/Excel files that the backend builds; saving or sharing them is up to the caller. */
export const ReportService = {
  /** Web: the file as a Blob, through the shared HTTP client (session header and error handling included). */
  async fetchBlob(path: string): Promise<Blob> {
    const { data } = await httpClient.get<Blob>(path, { responseType: 'blob' });
    return data;
  },

  /** Native: downloads the file into the cache folder and returns its URI. */
  async downloadToCache(path: string, fileName: string, token: string): Promise<string> {
    const destination = new File(Paths.cache, fileName);
    try {
      const file = await File.downloadFileAsync(`${BASE_URL}${path}`, destination, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        idempotent: true,
      });
      return file.uri;
    } catch {
      // The native error is technical English text; the screen shows an actionable message instead.
      throw new Error(REPORT_DOWNLOAD_FAILED_MESSAGE);
    }
  },
};
