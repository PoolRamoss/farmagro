import { USER_ROLE, type UserRole } from '../../../shared/constants/roles';
import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import type { Person } from '../../persons/types/person.types';
import { SALES_CHANNEL } from '../../sales/constants/saleOptions';
import type { Sale } from '../../sales/types/sale.types';

export interface PersonStats {
  total: number;
  active: number;
  customers: number;
}

/** Person counters plus the online orders the staff still has to handle. */
export interface DashboardStats extends PersonStats {
  pendingWebOrders: number;
}

export const EMPTY_DASHBOARD_STATS: DashboardStats = { total: 0, active: 0, customers: 0, pendingWebOrders: 0 };

/** Roles allowed to see the person counters on the dashboard. */
export const PERSON_STATS_ROLES: UserRole[] = [USER_ROLE.admin, USER_ROLE.seller];

export function canSeePersonStats(role: UserRole | undefined): boolean {
  return role !== undefined && PERSON_STATS_ROLES.includes(role);
}

/**
 * Totals shown on the dashboard, computed from the persons list. "Active users" are the active staff
 * accounts that operate the system; customers are counted apart.
 */
export function calculatePersonStats(persons: readonly Person[]): PersonStats {
  return {
    total: persons.length,
    active: persons.filter((person) => person.status && person.role !== USER_ROLE.customer).length,
    customers: persons.filter((person) => person.role === USER_ROLE.customer).length,
  };
}

/** Online orders still PENDING: the staff confirms their payment and prepares their delivery. */
export function countPendingWebOrders(pendingSales: readonly Sale[]): number {
  return pendingSales.filter((sale) => sale.salesChannel === SALES_CHANNEL.web && sale.status === TRANSACTION_STATUS.pending).length;
}
