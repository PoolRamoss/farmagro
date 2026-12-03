import { describe, expect, it } from 'vitest';
import { toDistribution, toTransactionSummary } from './analyticsParsers';
import { getCurrentMonthRange, getPreviousRange, percentChange } from './periods';

describe('analytics parsers', () => {
  it('normalizes distributions, computing missing percentages', () => {
    const result = toDistribution({ distribution: [{ ubigeo_id: 150409, suppliers: 3 }, { ubigeo_id: null, suppliers: 1 }] }, 'ubigeo_id', 'suppliers');
    expect(result).toEqual({
      total: 4,
      items: [{ key: '150409', total: 3, percentage: 75 }, { key: 'UNKNOWN', total: 1, percentage: 25 }],
    });
  });

  it('maps the backend "void" counter to cancelled transactions and reads the paid amount', () => {
    expect(toTransactionSummary({
      total_orders: 3, total_amount: '2000.50', paid_amount: 1500, avg_amount: 666.83, paid: 2, pending: 1, void: 1,
    }, 'total_orders'))
      .toEqual({ count: 3, totalAmount: 2000.5, paidAmount: 1500, averageAmount: 666.83, paid: 2, pending: 1, cancelled: 1 });
  });

  it('rejects empty responses instead of plotting them as zero', () => {
    expect(() => toDistribution(null, 'role')).toThrow('La respuesta de indicadores analíticos llegó vacía o incompleta.');
  });

  it('rejects a response without its list instead of showing it as no data', () => {
    expect(() => toDistribution({ total: 0 }, 'role')).toThrow('La respuesta de indicadores analíticos no tiene los campos requeridos.');
  });

  it('keeps an empty list as a valid distribution without data', () => {
    expect(toDistribution({ distribution: [] }, 'role')).toEqual({ total: 0, items: [] });
  });
});

describe('analytics periods', () => {
  it('compares a range with the previous period of the same length', () => {
    expect(getPreviousRange({ from: '2026-11-01', to: '2026-11-30' })).toEqual({ from: '2026-10-02', to: '2026-10-31' });
    expect(getCurrentMonthRange('2026-11-12')).toEqual({ from: '2026-11-01', to: '2026-11-12' });
  });

  it('returns null change when there is no previous value', () => {
    expect(percentChange(120, 100)).toBe(20);
    expect(percentChange(80, 100)).toBe(-20);
    expect(percentChange(50, 0)).toBeNull();
  });
});
