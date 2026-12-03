import { buildExpiryAlerts, buildLowStockAlerts, EXPIRY_ALERT_DAYS } from '@/features/products/utils/inventory-alerts';
import type { Product } from '@/types/product.types';
import { daysUntil, isBusinessToday, nowAsBusinessDateTime } from '@/utils/date';

const NOW = new Date('2026-11-13T15:00:00Z');

const daysFromNow = (days: number) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

const PRODUCT: Product = {
  id: 'PRD001',
  name: 'Glyphosate',
  requiresLicense: false,
  categories: [],
  active: true,
  presentationRecords: [],
  presentations: [
    {
      id: 'PST001',
      label: 'Jug 1L',
      salePrice: 38,
      currentStock: 4,
      active: true,
      batches: [
        { id: 'LOT001', batchNumber: 'A', stock: 2, active: true, expirationDate: daysFromNow(10) },
        { id: 'LOT002', batchNumber: 'B', stock: 2, active: true, expirationDate: daysFromNow(-1) },
        { id: 'LOT003', batchNumber: 'C', stock: 9, active: true, expirationDate: daysFromNow(EXPIRY_ALERT_DAYS + 30) },
        { id: 'LOT004', batchNumber: 'D', stock: 0, active: true, expirationDate: daysFromNow(3) },
      ],
    },
  ],
};

describe('inventory alerts', () => {
  it('lists batches expiring soon, already expired first', () => {
    const alerts = buildExpiryAlerts([PRODUCT], NOW);
    expect(alerts.map((alert) => alert.batchNumber)).toEqual(['B', 'A']);
    expect(alerts[0].daysRemaining).toBeLessThanOrEqual(0);
  });

  it('ignores inactive products and presentations', () => {
    const inactiveProduct = { ...PRODUCT, id: 'PRD002', active: false };
    const inactivePresentation = { ...PRODUCT, id: 'PRD003', presentations: [{ ...PRODUCT.presentations[0], id: 'PST003', active: false }] };
    expect(buildLowStockAlerts([inactiveProduct, inactivePresentation])).toEqual([]);
    expect(buildExpiryAlerts([inactiveProduct, inactivePresentation], NOW)).toEqual([]);
  });

  it('flags presentations under the low-stock threshold', () => {
    expect(buildLowStockAlerts([PRODUCT])).toEqual([
      { key: 'PST001', productName: 'Glyphosate', presentationLabel: 'Jug 1L', stock: 4 },
    ]);
  });
});

describe('business dates', () => {
  it('formats Lima wall-clock time without a zone suffix', () => {
    expect(nowAsBusinessDateTime(NOW)).toBe('2026-11-13T10:00:00');
    expect(isBusinessToday('2026-11-13T08:30:00', NOW)).toBe(true);
    expect(isBusinessToday(undefined, NOW)).toBe(false);
  });

  it('counts expiry by the Lima calendar date even near midnight in another timezone', () => {
    expect(daysUntil('2026-11-14T00:00:00', new Date('2026-11-14T04:30:00Z'))).toBe(1);
  });
});
