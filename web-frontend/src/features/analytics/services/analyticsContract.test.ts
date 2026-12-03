import type { AxiosAdapter } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import spec from '../../../../docs/api/analytics-api.openapi.json';
import { analyticsClient } from '../../../shared/api/httpClient';
import { deliveriesAnalyticsService } from './deliveriesAnalyticsService';
import { personsAnalyticsService } from './personsAnalyticsService';
import { productsAnalyticsService } from './productsAnalyticsService';
import { salesAnalyticsService } from './salesAnalyticsService';
import { suppliersAnalyticsService } from './suppliersAnalyticsService';

/** Every analytics request must target a path and query parameters declared by the analytics backend. */
describe('analytics API contract', () => {
  const captured: Array<{ path: string; params: string[] }> = [];
  const originalAdapter = analyticsClient.defaults.adapter;
  const range = { from: '2026-11-01', to: '2026-11-30' };

  beforeEach(() => {
    captured.length = 0;
    const adapter: AxiosAdapter = async (config) => {
      const params = Object.entries((config.params ?? {}) as Record<string, unknown>)
        .filter(([, value]) => value !== undefined).map(([key]) => key);
      captured.push({ path: config.url ?? '', params });
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };
    analyticsClient.defaults.adapter = adapter;
  });

  afterEach(() => {
    analyticsClient.defaults.adapter = originalAdapter;
  });

  it('uses only declared endpoints and query parameters', async () => {
    await Promise.allSettled([
      personsAnalyticsService.getDocumentTypes(), personsAnalyticsService.getClientRetention(),
      personsAnalyticsService.getClientsByLocation(), personsAnalyticsService.getRoles('active'),
      personsAnalyticsService.getRecentRegistrations(30),
      productsAnalyticsService.getToxicity(), productsAnalyticsService.getLicenseKpi(), productsAnalyticsService.getByCategory(),
      productsAnalyticsService.getCriticalStock(70), productsAnalyticsService.getExpiringLots(180), productsAnalyticsService.getStockValue(),
      suppliersAnalyticsService.getDocumentTypes(), suppliersAnalyticsService.getRetention(), suppliersAnalyticsService.getByCategory(),
      suppliersAnalyticsService.getRecent(90), suppliersAnalyticsService.getByLocation(), suppliersAnalyticsService.getTopVariety(10),
      salesAnalyticsService.getSalesSummary(range), salesAnalyticsService.getSalesByStatus(), salesAnalyticsService.getSalesByChannel(),
      salesAnalyticsService.getSalesByPaymentMethod(), salesAnalyticsService.getTopSoldProducts(10),
      salesAnalyticsService.getPurchasesSummary(range), salesAnalyticsService.getPurchasesByStatus(),
      salesAnalyticsService.getTopSuppliers(10), salesAnalyticsService.getTopPurchasedProducts(10),
      deliveriesAnalyticsService.getSummary(), deliveriesAnalyticsService.getByStatus(), deliveriesAnalyticsService.getByType(),
      deliveriesAnalyticsService.getByDepartment(range), deliveriesAnalyticsService.getFulfillment(),
      deliveriesAnalyticsService.getLate(), deliveriesAnalyticsService.getDeliveredValue(),
    ]);

    const paths = spec.paths as Record<string, { get: { parameters: Array<{ name: string }> } }>;
    expect(captured).toHaveLength(Object.keys(paths).length);
    for (const request of captured) {
      const operation = paths[request.path]?.get;
      expect(operation, `undeclared path ${request.path}`).toBeDefined();
      const declared = operation.parameters.map((parameter) => parameter.name);
      expect(request.params.filter((param) => !declared.includes(param)), request.path).toEqual([]);
    }
  });
});
