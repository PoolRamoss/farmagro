import { analyticsClient } from '../../../shared/api/httpClient';
import { readNumber, type UnknownRecord } from '../../../shared/api/responseGuards';
import type {
  CriticalStock,
  Distribution,
  ExpiringLots,
  LicenseKpi,
  StockValue,
  TrafficLight,
} from '../types/analytics.types';
import {
  readRenamedNumber,
  readRenamedString,
  readRequiredList,
  readStringValue,
  toDistribution,
  toRecord,
} from '../utils/analyticsParsers';

const TRAFFIC_LIGHTS: readonly TrafficLight[] = ['RED', 'ORANGE', 'YELLOW'];

/** Unknown colours fall back to YELLOW, the mildest warning. */
function toTrafficLight(value: string): TrafficLight {
  const normalized = value.toUpperCase();
  return TRAFFIC_LIGHTS.find((light) => light === normalized) ?? 'YELLOW';
}

/**
 * Keys returned by the analytics API (products_service.py / product_repository.py). Builds from
 * before the English rename sent `categoria` and `valor`; they are read as the previous keys.
 */
const CATEGORY_KEY = 'category';
const VALUE_KEY = 'stock_value';
const TOXICITY_KEY = 'level';
const PREVIOUS_CATEGORY_KEY = 'categoria';
const PREVIOUS_VALUE_KEY = 'valor';

function toCategoryValue(row: UnknownRecord) {
  return {
    category: readRenamedString(row, CATEGORY_KEY, PREVIOUS_CATEGORY_KEY) || 'UNKNOWN',
    value: readRenamedNumber(row, VALUE_KEY, PREVIOUS_VALUE_KEY),
  };
}

/** `/analytics/products/*` — catalog and inventory indicators from MongoDB. */
export const productsAnalyticsService = {
  getToxicity: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/products/toxicity', { signal }).then((r) => toDistribution(r.data, TOXICITY_KEY)),

  getLicenseKpi: (signal?: AbortSignal): Promise<LicenseKpi> =>
    analyticsClient.get<unknown>('/products/license-kpi', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        total: readNumber(record, 'total'),
        licensedCount: readNumber(record, 'licensed_count'),
        unlicensedCount: readNumber(record, 'unlicensed_count'),
        licensedPercentage: readNumber(record, 'licensed_percentage'),
      };
    }),

  getByCategory: (signal?: AbortSignal): Promise<Distribution> =>
    analyticsClient.get<unknown>('/products/by-category', { signal }).then((r) => toDistribution(r.data, 'category', 'products')),

  getCriticalStock: (threshold: number, signal?: AbortSignal): Promise<CriticalStock> =>
    analyticsClient.get<unknown>('/products/critical-stock', { params: { threshold }, signal }).then((r) => {
      const record = toRecord(r.data);
      const items = readRequiredList(record, 'presentations').map((row) => ({
        productId: readStringValue(row, 'product_id'),
        product: readStringValue(row, 'product'),
        presentation: readStringValue(row, 'presentation'),
        stock: readNumber(row, 'stock'),
        threshold: readNumber(row, 'threshold', threshold),
      }));
      return { threshold: readNumber(record, 'threshold', threshold), totalCritical: readNumber(record, 'total_critical', items.length), items };
    }),

  getExpiringLots: (days: number, signal?: AbortSignal): Promise<ExpiringLots> =>
    analyticsClient.get<unknown>('/products/expiring-lots', { params: { days }, signal }).then((r) => {
      const record = toRecord(r.data);
      const summary = toRecord(record.summary);
      return {
        daysLimit: readNumber(record, 'days_limit', days),
        summary: { RED: readNumber(summary, 'red'), ORANGE: readNumber(summary, 'orange'), YELLOW: readNumber(summary, 'yellow') },
        lots: readRequiredList(record, 'lots').map((row) => ({
          productId: readStringValue(row, 'product_id'),
          product: readStringValue(row, 'product'),
          batch: readStringValue(row, 'batch'),
          stock: readNumber(row, 'stock'),
          expires: readStringValue(row, 'expires'),
          daysRemaining: readNumber(row, 'days_remaining'),
          trafficLight: toTrafficLight(readStringValue(row, 'traffic_light')),
        })),
      };
    }),

  getStockValue: (signal?: AbortSignal): Promise<StockValue> =>
    analyticsClient.get<unknown>('/products/stock-value', { signal }).then((r) => {
      const record = toRecord(r.data);
      return {
        totalValue: readNumber(record, 'total_value'),
        byCategory: readRequiredList(record, 'by_category').map(toCategoryValue),
      };
    }),
};
