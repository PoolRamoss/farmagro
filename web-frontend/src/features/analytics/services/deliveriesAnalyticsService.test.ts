import type { AxiosAdapter } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { analyticsClient } from '../../../shared/api/httpClient';
import { deliveriesAnalyticsService } from './deliveriesAnalyticsService';

type DepartmentKey = 'department' | 'departament';

/** Department rows as the analytics API answers them, with the current key or the one used before the rename. */
function responses(key: DepartmentKey): Record<string, unknown> {
  return {
    '/deliveries/by-department': { distribution: [{ [key]: 'Lima', total: 3 }, { [key]: null, total: 1 }] },
    '/deliveries/late': { total: 1, deliveries: [{ id_delivery: 7, [key]: 'Ica', days_late: 2 }] },
    '/deliveries/value-by-department': { total_delivered_amount: 150, by_department: [{ [key]: 'Cusco', amount_delivered: 150 }] },
  };
}

describe('deliveriesAnalyticsService department key', () => {
  const originalAdapter = analyticsClient.defaults.adapter;

  afterEach(() => {
    analyticsClient.defaults.adapter = originalAdapter;
  });

  function mockResponses(key: DepartmentKey) {
    const bodies = responses(key);
    const adapter: AxiosAdapter = async (config) => ({
      data: bodies[config.url ?? ''] ?? {}, status: 200, statusText: 'OK', headers: {}, config,
    });
    analyticsClient.defaults.adapter = adapter;
  }

  it.each<DepartmentKey>(['department', 'departament'])('reads the department from the `%s` key', async (key) => {
    mockResponses(key);
    const byDepartment = await deliveriesAnalyticsService.getByDepartment({ from: '', to: '' });
    expect(byDepartment.items.map((item) => item.key)).toEqual(['Lima', 'UNKNOWN']);
    const late = await deliveriesAnalyticsService.getLate();
    expect(late.map((delivery) => delivery.department)).toEqual(['Ica']);
    const delivered = await deliveriesAnalyticsService.getDeliveredValue();
    expect(delivered.byDepartment).toEqual([{ department: 'Cusco', amount: 150 }]);
  });
});
