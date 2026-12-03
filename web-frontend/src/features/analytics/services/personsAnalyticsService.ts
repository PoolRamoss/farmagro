import { analyticsClient } from '../../../shared/api/httpClient';
import { readNumber } from '../../../shared/api/responseGuards';
import type {
  ClientRetention,
  ClientsByLocation,
  Distribution,
  PersonStatusFilter,
  RecentRegistrations,
} from '../types/analytics.types';
import { readRequiredList, toDistribution, toRecord, toShares } from '../utils/analyticsParsers';

/** `/analytics/persons/*` — indicators computed from MongoDB persons. */
export const personsAnalyticsService = {
  getDocumentTypes: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/persons/doc-type', { signal }).then((r) => toDistribution(r.data, 'doc_type')),

  getClientRetention: (signal?: AbortSignal): Promise<ClientRetention> =>
    analyticsClient.get<unknown>('/persons/client-retention', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        totalClients: readNumber(record, 'total_clients'),
        activeClients: readNumber(record, 'active_clients'),
        inactiveClients: readNumber(record, 'inactive_clients'),
        retentionRate: readNumber(record, 'retention_rate'),
        churnRate: readNumber(record, 'churn_rate'),
      };
    }),

  getClientsByLocation: (signal?: AbortSignal): Promise<ClientsByLocation> =>
    analyticsClient.get<unknown>('/persons/clients-by-ubigeo', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        withLocation: readNumber(record, 'clients_with_ubigeo'),
        withoutLocation: readNumber(record, 'clients_without_ubigeo'),
        items: toShares(readRequiredList(record, 'distribution'), 'ubigeo_id', 'total_clients').items,
      };
    }),

  getRoles: (status: PersonStatusFilter, signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/persons/role-distribution', { params: { status }, signal })
      .then((r) => toDistribution(r.data, 'role')),

  getRecentRegistrations: (days: number, signal?: AbortSignal): Promise<RecentRegistrations> =>
    analyticsClient.get<unknown>('/persons/recent-registrations', { params: { days }, signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        days: readNumber(record, 'days', days),
        totalRegistered: readNumber(record, 'total_registered'),
        byRole: toShares(readRequiredList(record, 'by_role'), 'role').items,
      };
    }),
};
