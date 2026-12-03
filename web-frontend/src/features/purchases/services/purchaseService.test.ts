import type { AxiosAdapter } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { purchaseService } from './purchaseService';

const TOTAL_PURCHASES = 130;
const originalAdapter = httpClient.defaults.adapter;

describe('purchaseService.getAll', () => {
  afterEach(() => {
    httpClient.defaults.adapter = originalAdapter;
  });

  it('walks every page so inventory sees more than the 100 rows of one backend page', async () => {
    const requested: Array<{ page: number; size: number }> = [];
    const adapter: AxiosAdapter = async (config) => {
      const { page, size } = config.params as { page: number; size: number };
      requested.push({ page, size });
      const start = page * size;
      const rows = Array.from({ length: Math.max(0, Math.min(size, TOTAL_PURCHASES - start)) },
        (_, index) => ({ idPurchase: start + index + 1, subtotal: 100, igv: 18, total: 118, status: 'PAID', details: [] }));
      return { data: rows, status: 200, statusText: 'OK', headers: {}, config };
    };
    httpClient.defaults.adapter = adapter;

    const purchases = await purchaseService.getAll();

    expect(purchases).toHaveLength(TOTAL_PURCHASES);
    expect(new Set(purchases.map((purchase) => purchase.idPurchase)).size).toBe(TOTAL_PURCHASES);
    expect(requested.every(({ size }) => size <= 100)).toBe(true);
  });

  it('rejects a purchase without its total instead of reading it as zero', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      data: [{ idPurchase: 1, subtotal: 100, igv: 18, status: 'PENDING', details: [] }],
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    httpClient.defaults.adapter = adapter;

    await expect(purchaseService.getAll()).rejects.toMatchObject({ kind: 'invalid-response' });
  });
});
