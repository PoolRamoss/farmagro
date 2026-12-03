import type { InternalAxiosRequestConfig } from 'axios';
import { DEFAULT_PAGE_SIZE } from '@/constants/config';
import { httpClient } from '@/services/http-client';
import { PurchaseService } from '@/services/purchase.service';

const TOTAL_PURCHASES = 130;
const originalAdapter = httpClient.defaults.adapter;

afterEach(() => {
  httpClient.defaults.adapter = originalAdapter;
});

describe('paginated lists', () => {
  it('walks every page so a purchase list longer than one backend page is complete', async () => {
    const requestedPages: number[] = [];
    httpClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      const { page, size } = config.params as { page: number; size: number };
      requestedPages.push(page);
      const start = page * size;
      const data = Array.from({ length: Math.max(0, Math.min(size, TOTAL_PURCHASES - start)) }, (_, index) => ({
        idPurchase: start + index + 1, status: 'PENDING', invoiceNumber: `F001-${start + index + 1}`, details: [],
      }));
      return { status: 200, statusText: 'OK', data, headers: {}, config };
    }) as never;

    const purchases = await PurchaseService.listByStatus('PENDING');

    expect(purchases).toHaveLength(TOTAL_PURCHASES);
    expect(new Set(purchases.map((purchase) => purchase.id)).size).toBe(TOTAL_PURCHASES);
    expect(requestedPages).toEqual([0, 1]);
    expect(DEFAULT_PAGE_SIZE).toBeLessThanOrEqual(100);
  });
});
