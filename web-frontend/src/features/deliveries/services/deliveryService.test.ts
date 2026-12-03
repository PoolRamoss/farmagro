import type { AxiosAdapter } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { deliveryService } from './deliveryService';

const originalAdapter = httpClient.defaults.adapter;

function respondWith(rows: unknown[]) {
  const adapter: AxiosAdapter = async (config) => ({ data: rows, status: 200, statusText: 'OK', headers: {}, config });
  httpClient.defaults.adapter = adapter;
}

const DELIVERY = { idDelivery: 4, deliveryType: 'Pickup', reference: 'ENT-4', status: 'ON_THE_WAY' };

describe('deliveryService', () => {
  afterEach(() => {
    httpClient.defaults.adapter = originalAdapter;
  });

  it('keeps the status and type the backend sends', async () => {
    respondWith([DELIVERY]);

    await expect(deliveryService.getAll()).resolves.toMatchObject([{ idDelivery: 4, deliveryType: 'Pickup', status: 'ON_THE_WAY' }]);
  });

  it('rejects an unknown status or type instead of guessing one', async () => {
    respondWith([{ ...DELIVERY, status: 'LOST' }]);
    await expect(deliveryService.getAll()).rejects.toMatchObject({ kind: 'invalid-response' });

    respondWith([{ ...DELIVERY, deliveryType: 'Drone' }]);
    await expect(deliveryService.getAll()).rejects.toMatchObject({ kind: 'invalid-response' });
  });
});
