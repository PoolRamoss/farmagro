import type { AxiosAdapter } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { analyticsClient } from '../../../shared/api/httpClient';
import { productsAnalyticsService } from './productsAnalyticsService';

/** Payloads shaped exactly like backend-analitico/app/services/analytics/products_service.py. */
const RESPONSES: Record<string, unknown> = {
  '/products/toxicity': {
    indicator: 'Products by toxicity level',
    distribution: [
      { level: 'I', total: 3, percentage: 30 },
      { level: 'III', total: 7, percentage: 70 },
    ],
  },
  '/products/stock-value': {
    total_value: 1500,
    by_category: [
      { category: 'FUNGICIDA', stock_value: 1000 },
      { category: 'HERBICIDA', stock_value: 500 },
    ],
  },
};

describe('productsAnalyticsService response mapping', () => {
  const originalAdapter = analyticsClient.defaults.adapter;

  afterEach(() => {
    analyticsClient.defaults.adapter = originalAdapter;
  });

  function mockResponses() {
    const adapter: AxiosAdapter = async (config) => ({
      data: RESPONSES[config.url ?? ''] ?? {}, status: 200, statusText: 'OK', headers: {}, config,
    });
    analyticsClient.defaults.adapter = adapter;
  }

  it('reads the toxicity level from the `level` key', async () => {
    mockResponses();
    const toxicity = await productsAnalyticsService.getToxicity();
    expect(toxicity.items.map((item) => item.key)).toEqual(['I', 'III']);
    expect(toxicity.total).toBe(10);
  });

  it('reads stock value rows from `category` and `stock_value`', async () => {
    mockResponses();
    const stockValue = await productsAnalyticsService.getStockValue();
    expect(stockValue.byCategory).toEqual([
      { category: 'FUNGICIDA', value: 1000 },
      { category: 'HERBICIDA', value: 500 },
    ]);
  });

  it('rejects expiring lots without their summary and list', async () => {
    mockResponses();
    await expect(productsAnalyticsService.getExpiringLots(30))
      .rejects.toThrow('La respuesta de indicadores analíticos llegó vacía o incompleta.');
  });

  it('maps unknown traffic lights to YELLOW without casting the payload', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      data: {
        days_limit: 30,
        summary: { red: 1, orange: 0, yellow: 1 },
        lots: [
          { product: 'A', batch: 'L1', traffic_light: 'red' },
          { product: 'B', batch: 'L2', traffic_light: 'purple' },
        ],
      },
      status: 200, statusText: 'OK', headers: {}, config,
    });
    analyticsClient.defaults.adapter = adapter;
    const expiring = await productsAnalyticsService.getExpiringLots(30);
    expect(expiring.lots.map((lot) => lot.trafficLight)).toEqual(['RED', 'YELLOW']);
    expect(expiring.summary).toEqual({ RED: 1, ORANGE: 0, YELLOW: 1 });
  });

  it('still reads stock value rows sent with the previous Spanish keys', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      data: { total_value: 30, by_category: [{ categoria: 'FUNGICIDA', valor: 30 }] },
      status: 200, statusText: 'OK', headers: {}, config,
    });
    analyticsClient.defaults.adapter = adapter;
    const stockValue = await productsAnalyticsService.getStockValue();
    expect(stockValue.byCategory).toEqual([{ category: 'FUNGICIDA', value: 30 }]);
  });
});
