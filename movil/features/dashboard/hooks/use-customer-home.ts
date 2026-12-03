import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { ProductService } from '@/services/product.service';
import { SaleService } from '@/services/sale.service';
import { useAuthStore } from '@/store/auth.store';
import type { Product } from '@/types/product.types';
import type { Sale } from '@/types/sale.types';

const FEATURED_PRODUCTS = 6;
const RECENT_ORDERS = 3;

export interface CustomerHome {
  featuredProducts: Product[];
  recentOrders: Sale[];
}

const EMPTY_HOME: CustomerHome = { featuredProducts: [], recentOrders: [] };

/** Featured catalog products plus the signed-in customer's latest orders. */
export function useCustomerHome(): FetchState<CustomerHome> {
  const customerId = useAuthStore((state) => state.userId);
  const fetcher = useCallback(
    async (signal: AbortSignal): Promise<CustomerHome> => {
      const [products, orders] = await Promise.all([
        ProductService.list('active', signal),
        SaleService.listByCustomer(customerId, signal),
      ]);
      return {
        featuredProducts: products.slice(0, FEATURED_PRODUCTS),
        recentOrders: orders.slice(0, RECENT_ORDERS),
      };
    },
    [customerId],
  );
  return useFetch(fetcher, EMPTY_HOME);
}
