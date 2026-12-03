import { useCallback } from 'react';
import { TRANSACTION_STATUS } from '../../../shared/constants/transactionStatus';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { formatResourceValue } from '../../../shared/utils/format';
import { useAuthStore } from '../../auth/store/authStore';
import { personService } from '../../persons/services/personService';
import { saleService } from '../../sales/services/saleService';
import { QUICK_LINKS, STAT_CARDS, type QuickLinkDefinition } from '../constants/dashboardItems';
import {
  calculatePersonStats,
  canSeePersonStats,
  countPendingWebOrders,
  EMPTY_DASHBOARD_STATS,
  type DashboardStats,
} from '../utils/dashboardStats';

/** A counter ready to render: its value already reflects loading (`...`), error (`—`) or data. */
export interface DashboardStatCard {
  label: string;
  icon: string;
  color: string;
  value: string | number;
}

/**
 * View model of the dashboard. Loads the counters, resolves each card value for the current load state
 * and selects the cards and links allowed for the user's role, so DashboardPage only renders the result.
 */
export function useDashboardData() {
  const user = useAuthStore((state) => state.user);
  const showStats = canSeePersonStats(user?.role);

  const loadStats = useCallback(async (signal: AbortSignal): Promise<DashboardStats> => {
    if (!showStats) return EMPTY_DASHBOARD_STATS;
    const [persons, pendingSales] = await Promise.all([personService.getAll(signal), saleService.getByStatus(TRANSACTION_STATUS.pending, signal)]);
    return { ...calculatePersonStats(persons), pendingWebOrders: countPendingWebOrders(pendingSales) };
  }, [showStats]);
  const stats = useAsyncResource(loadStats, EMPTY_DASHBOARD_STATS);

  const role = user?.role;
  const statCards: DashboardStatCard[] = role
    ? STAT_CARDS.filter((card) => card.roles.includes(role)).map((card) => ({
      label: card.label,
      icon: card.icon,
      color: card.color,
      value: formatResourceValue(stats.status, card.select(stats.data)),
    }))
    : [];
  const quickLinks: QuickLinkDefinition[] = role ? QUICK_LINKS.filter((link) => link.roles.includes(role)) : [];

  return {
    user,
    statCards,
    statsLoading: stats.status === 'loading',
    /** Message of a failed load, `null` while loading or once loaded. */
    statsError: stats.status === 'error' ? stats.error ?? '' : null,
    reloadStats: stats.reload,
    quickLinks,
  };
}
