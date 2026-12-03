import { describe, expect, it } from 'vitest';
import type { Person } from '../../persons/types/person.types';
import type { Sale } from '../../sales/types/sale.types';
import { calculatePersonStats, canSeePersonStats, countPendingWebOrders } from './dashboardStats';

const person = (overrides: Partial<Person>): Person => ({
  id: 'PER001', documentType: 'DNI', documentNumber: '12345678', firstNames: 'Ana', lastNames: 'Q',
  phone: '987654321', email: 'a@farmagro.pe', role: 'ADMIN', status: true, ...overrides,
});

describe('dashboard stats', () => {
  it('counts persons, active staff users and customers', () => {
    const persons = [
      person({}),
      person({ id: 'PER004', role: 'ALMAC', status: false }),
      person({ id: 'PER006', role: 'CLIENT' }),
      person({ id: 'PER007', role: 'CLIENT', status: false }),
    ];
    expect(calculatePersonStats(persons)).toEqual({ total: 4, active: 1, customers: 2 });
  });

  it('only shows person counters to admins and sellers', () => {
    expect(canSeePersonStats('ADMIN')).toBe(true);
    expect(canSeePersonStats('VEND')).toBe(true);
    expect(canSeePersonStats('DELIV')).toBe(false);
    expect(canSeePersonStats(undefined)).toBe(false);
  });

  it('counts only the pending online orders', () => {
    const sales = [
      { salesChannel: 'Web', status: 'PENDING' },
      { salesChannel: 'Store', status: 'PENDING' },
      { salesChannel: 'Web', status: 'PAID' },
    ] as Sale[];
    expect(countPendingWebOrders(sales)).toBe(1);
  });
});
