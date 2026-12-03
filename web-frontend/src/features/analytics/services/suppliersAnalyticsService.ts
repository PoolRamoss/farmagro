import { analyticsClient } from '../../../shared/api/httpClient';
import { readBoolean, readNumber, readStringArray } from '../../../shared/api/responseGuards';
import type { ActiveRatio, Distribution, RecentSuppliers, SupplierVariety } from '../types/analytics.types';
import { readRequiredList, readStringValue, toDistribution, toRecord } from '../utils/analyticsParsers';

/** `/analytics/suppliers/*` — supplier indicators from MongoDB. */
export const suppliersAnalyticsService = {
  getDocumentTypes: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/suppliers/doc-type', { signal }).then((r) => toDistribution(r.data, 'doc_type')),

  getRetention: (signal?: AbortSignal): Promise<ActiveRatio> =>
    analyticsClient.get<unknown>('/suppliers/retention', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        total: readNumber(record, 'total'),
        active: readNumber(record, 'active'),
        inactive: readNumber(record, 'inactive'),
        retentionRate: readNumber(record, 'retention_rate'),
        churnRate: readNumber(record, 'churn_rate'),
      };
    }),

  getByCategory: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/suppliers/by-category', { params: { status: 'all' }, signal })
      .then((r) => toDistribution(r.data, 'category', 'suppliers')),

  getRecent: (days: number, signal?: AbortSignal): Promise<RecentSuppliers> =>
    analyticsClient.get<unknown>('/suppliers/recent', { params: { days }, signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        days: readNumber(record, 'days', days),
        totalRegistered: readNumber(record, 'total_registered'),
        active: readNumber(record, 'active'),
        inactive: readNumber(record, 'inactive'),
      };
    }),

  getByLocation: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/suppliers/by-ubigeo', { signal }).then((r) => toDistribution(r.data, 'ubigeo_id', 'suppliers')),

  getTopVariety: (top: number, signal?: AbortSignal): Promise<SupplierVariety[]> =>
    analyticsClient.get<unknown>('/suppliers/top-variety', { params: { top }, signal }).then((r) =>
      readRequiredList(toRecord(r.data), 'suppliers').map((row) => ({
        id: readStringValue(row, 'id'),
        companyName: readStringValue(row, 'company_name'),
        documentType: readStringValue(row, 'doc_type'),
        documentNumber: readStringValue(row, 'doc_number'),
        categoryCount: readNumber(row, 'category_count'),
        categories: readStringArray(row, 'categories'),
        active: readBoolean(row, 'active'),
      }))),
};
