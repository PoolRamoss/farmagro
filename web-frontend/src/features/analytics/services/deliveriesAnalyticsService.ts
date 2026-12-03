import { analyticsClient } from '../../../shared/api/httpClient';
import { readNumber, type UnknownRecord } from '../../../shared/api/responseGuards';
import type {
  DateRange,
  DeliveredValue,
  DeliveryFulfillment,
  DeliverySummary,
  Distribution,
  LateDelivery,
} from '../types/analytics.types';
import {
  readRenamedString,
  readRequiredList,
  readStringValue,
  toDistribution,
  toRecord,
  toShares,
} from '../utils/analyticsParsers';

/**
 * The analytics API answers `department`. Builds from before that rename answered
 * `departament` (the spelling of the UBIGEO column), so both keys are read and the
 * screens work with either build.
 */
const DEPARTMENT_KEY = 'department';
const PREVIOUS_DEPARTMENT_KEY = 'departament';

function readDepartment(row: UnknownRecord): string {
  return readRenamedString(row, DEPARTMENT_KEY, PREVIOUS_DEPARTMENT_KEY);
}

/** `/analytics/deliveries/*` — logistics indicators from SQL Server. */
export const deliveriesAnalyticsService = {
  getSummary: (signal?: AbortSignal): Promise<DeliverySummary> =>
    analyticsClient.get<unknown>('/deliveries/summary', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        total: readNumber(record, 'total_deliveries'),
        delivered: readNumber(record, 'delivered'),
        pending: readNumber(record, 'pending'),
        onTheWay: readNumber(record, 'on_route'),
        cancelled: readNumber(record, 'void'),
        deliveryRate: readNumber(record, 'delivery_rate'),
      };
    }),

  getByStatus: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/deliveries/by-status', { signal }).then((r) => toDistribution(r.data, 'status')),

  getByType: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/deliveries/by-type', { signal }).then((r) => toDistribution(r.data, 'type')),

  getByDepartment: (range: DateRange, signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient
      .get<unknown>('/deliveries/by-department', {
        params: { date_from: range.from || undefined, date_to: range.to || undefined },
        signal,
      })
      .then((r) => toShares(
        readRequiredList(toRecord(r.data), 'distribution').map((row) => ({ ...row, [DEPARTMENT_KEY]: readDepartment(row) })),
        DEPARTMENT_KEY,
      )),

  getFulfillment: (signal?: AbortSignal): Promise<DeliveryFulfillment> =>
    analyticsClient.get<unknown>('/deliveries/fulfillment', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        totalDelivered: readNumber(record, 'total_delivered'),
        onTimeRate: readNumber(record, 'pct_on_time'),
        averageDelayDays: readNumber(record, 'avg_delay_days'),
      };
    }),

  getLate: (signal?: AbortSignal): Promise<LateDelivery[]> =>
    analyticsClient.get<unknown>('/deliveries/late', { signal }).then((r) =>
      readRequiredList(toRecord(r.data), 'deliveries').map((row) => ({
        idDelivery: readNumber(row, 'id_delivery'),
        invoiceNumber: readStringValue(row, 'invoice_number'),
        department: readDepartment(row),
        district: readStringValue(row, 'district'),
        status: readStringValue(row, 'status'),
        scheduledDate: readStringValue(row, 'scheduled_date'),
        daysLate: readNumber(row, 'days_late'),
      }))),

  getDeliveredValue: (signal?: AbortSignal): Promise<DeliveredValue> =>
    analyticsClient.get<unknown>('/deliveries/value-by-department', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        totalAmount: readNumber(record, 'total_delivered_amount'),
        byDepartment: readRequiredList(record, 'by_department').map((row) => ({
          department: readDepartment(row),
          amount: readNumber(row, 'amount_delivered'),
        })),
      };
    }),
};
