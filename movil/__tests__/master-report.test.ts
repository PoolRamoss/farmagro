import type { AxiosResponse } from 'axios';
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { BASE_URL } from '@/constants/config';
import { SharingUnavailableError } from '@/features/reports/utils/csv-file';
import { masterReportFileName, masterReportPath } from '@/features/reports/utils/master-report';
import { assertSharingAvailable } from '@/features/reports/utils/master-report-file';
import { httpClient } from '@/services/http-client';
import { REPORT_DOWNLOAD_FAILED_MESSAGE, ReportService } from '@/services/report.service';

// jest-expo runs as a native platform (not web), so the report goes through the file download.
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => undefined) }));
jest.mock('expo-file-system', () => {
  class File {
    uri = 'file:///cache/report';
    static downloadFileAsync = jest.fn(async () => {
      throw new Error('UnableToDownloadException: response has status 500');
    });
  }
  return { File, Paths: { cache: 'cache' } };
});

describe('master reports', () => {
  it('asks the backend for the records of the selected status', () => {
    expect(masterReportPath('products', 'pdf', 'active')).toBe('/products/export/pdf?status=active');
    expect(masterReportPath('suppliers', 'excel', 'inactive')).toBe('/suppliers/export/excel?status=inactive');
    expect(masterReportPath('persons', 'excel', 'all')).toBe('/persons/export/excel?status=all');
  });

  it('names the file after the catalog, the status and the Lima date', () => {
    const now = new Date('2026-12-02T03:00:00Z'); // still 1 December in Lima
    expect(masterReportFileName('suppliers', 'excel', 'inactive', now)).toBe('reporte_proveedores_inactivos_2026-12-01.xlsx');
    expect(masterReportFileName('persons', 'pdf', 'all', now)).toBe('reporte_personas_todos_2026-12-01.pdf');
  });

  it('turns a native download failure into a message the user can act on', async () => {
    await expect(
      ReportService.downloadToCache(masterReportPath('products', 'pdf', 'active'), 'reporte.pdf', 'token'),
    ).rejects.toThrow(REPORT_DOWNLOAD_FAILED_MESSAGE);
  });

  it('sends the session token with the native download and returns the cached file', async () => {
    jest.mocked(File.downloadFileAsync).mockImplementationOnce(async (_url, destination) => destination as File);
    const path = masterReportPath('products', 'pdf', 'active');

    await expect(ReportService.downloadToCache(path, 'reporte.pdf', 'token-1')).resolves.toBe('file:///cache/report');
    expect(File.downloadFileAsync).toHaveBeenLastCalledWith(`${BASE_URL}${path}`, expect.any(File), {
      headers: { Authorization: 'Bearer token-1' },
      idempotent: true,
    });
  });

  it('leaves the Authorization header out when there is no session token', async () => {
    jest.mocked(File.downloadFileAsync).mockImplementationOnce(async (_url, destination) => destination as File);

    await ReportService.downloadToCache(masterReportPath('persons', 'excel', 'all'), 'reporte.xlsx', '');
    expect(File.downloadFileAsync).toHaveBeenLastCalledWith(expect.any(String), expect.any(File), {
      headers: {},
      idempotent: true,
    });
  });

  it('brings the web report as a Blob through the shared HTTP client', async () => {
    const report = new Blob(['%PDF-1.7']);
    const get = jest.spyOn(httpClient, 'get').mockResolvedValueOnce({ data: report } as AxiosResponse<Blob>);
    const path = masterReportPath('suppliers', 'pdf', 'all');

    await expect(ReportService.fetchBlob(path)).resolves.toBe(report);
    expect(get).toHaveBeenCalledWith(path, { responseType: 'blob' });
  });

  it('stops before downloading when the phone cannot share files', async () => {
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(false);
    await expect(assertSharingAvailable()).rejects.toBeInstanceOf(SharingUnavailableError);
  });
});
