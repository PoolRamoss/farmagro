import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { DeliveryService } from '@/services/delivery.service';
import { PersonService } from '@/services/person.service';
import { ProductService } from '@/services/product.service';
import { SaleService } from '@/services/sale.service';
import type { Delivery } from '@/types/delivery.types';
import type { Sale } from '@/types/sale.types';
import { isBusinessToday } from '@/utils/date';
import { roundMoney } from '@/utils/money';
import { countPendingWebOrders } from '../utils/pending-orders';

const RECENT_ITEMS = 5;

export interface AdminDashboard {
  todaySales: Sale[];
  todayRevenue: number;
  pendingSales: number;
  pendingWebOrders: number;
  activeDeliveries: Delivery[];
  personCount: number;
  activeProductCount: number;
  /** Sections whose request failed; the rest of the dashboard still renders. */
  failedSections: string[];
}

const EMPTY_DASHBOARD: AdminDashboard = {
  todaySales: [],
  todayRevenue: 0,
  pendingSales: 0,
  pendingWebOrders: 0,
  activeDeliveries: [],
  personCount: 0,
  activeProductCount: 0,
  failedSections: [],
};

function valueOr<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === 'fulfilled' ? result.value : fallback;
}

/**
 * Loads every dashboard source in parallel. Sales and deliveries (SQL Server) can fail independently of
 * persons and products (MongoDB), so each failure is reported per section instead of blanking the screen.
 */
export function useAdminDashboard(): FetchState<AdminDashboard> {
  const fetcher = useCallback(async (signal: AbortSignal): Promise<AdminDashboard> => {
    const [sales, deliveries, persons, products] = await Promise.allSettled([
      SaleService.list(signal),
      DeliveryService.list(signal),
      PersonService.list({ status: 'all' }, signal),
      ProductService.list('active', signal),
    ]);
    const allSales = valueOr(sales, []);
    const todaySales = allSales.filter((sale) => isBusinessToday(sale.saleDate));
    const failedSections = [
      sales.status === 'rejected' ? 'ventas' : null,
      deliveries.status === 'rejected' ? 'entregas' : null,
      persons.status === 'rejected' ? 'personas' : null,
      products.status === 'rejected' ? 'productos' : null,
    ].filter((section): section is string => section !== null);
    return {
      todaySales: todaySales.slice(0, RECENT_ITEMS),
      // Revenue = collected money: only PAID sales (same rule as the reports and the web analytics).
      todayRevenue: roundMoney(todaySales.filter((sale) => sale.status === 'PAID').reduce((sum, sale) => sum + sale.total, 0)),
      pendingSales: allSales.filter((sale) => sale.status === 'PENDING').length,
      pendingWebOrders: countPendingWebOrders(allSales),
      activeDeliveries: valueOr(deliveries, [])
        .filter((delivery) => delivery.status === 'PENDING' || delivery.status === 'ON_THE_WAY')
        .slice(0, RECENT_ITEMS),
      personCount: valueOr(persons, []).length,
      activeProductCount: valueOr(products, []).length,
      failedSections,
    };
  }, []);
  return useFetch(fetcher, EMPTY_DASHBOARD);
}
