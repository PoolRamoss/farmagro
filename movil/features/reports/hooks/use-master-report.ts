import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useAsyncAction } from '@/hooks/use-async-action';
import { ReportService } from '@/services/report.service';
import { useAuthStore } from '@/store/auth.store';
import type { StatusFilter } from '@/types/person.types';
import { notifySuccess } from '@/utils/haptics';
import { assertSharingAvailable, saveReportInBrowser, shareReportFile } from '../utils/master-report-file';
import {
  MASTER_REPORT_MIME_TYPES,
  masterReportFileName,
  masterReportPath,
  type MasterReportFormat,
  type MasterReportResource,
} from '../utils/master-report';

/**
 * PDF/Excel report of a catalog for the status selected on screen; one download at a time. ReportService brings the
 * file from the backend; web browsers download it and phones open the share sheet.
 */
export function useMasterReport(resource: MasterReportResource) {
  const token = useAuthStore((state) => state.token);
  const { run, pending, error, clearError } = useAsyncAction();

  const exportReport = useCallback(
    (format: MasterReportFormat, status: StatusFilter) =>
      run(async () => {
        const path = masterReportPath(resource, format, status);
        const fileName = masterReportFileName(resource, format, status);
        const mimeType = MASTER_REPORT_MIME_TYPES[format];
        if (Platform.OS === 'web') {
          saveReportInBrowser(await ReportService.fetchBlob(path), fileName, mimeType);
        } else {
          await assertSharingAvailable();
          const uri = await ReportService.downloadToCache(path, fileName, token);
          await shareReportFile(uri, mimeType);
        }
        notifySuccess();
      }),
    [resource, run, token],
  );

  return { exportReport, exporting: pending, error, clearError };
}
