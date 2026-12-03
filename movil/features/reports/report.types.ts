/** View models of the reports module, in a kebab-case `<entity>.types.ts` file like every contract module. */
import type { Delivery } from '@/types/delivery.types';
import type { Person } from '@/types/person.types';
import type { Product } from '@/types/product.types';
import type { Sale } from '@/types/sale.types';

/** Key used for sales whose payment method or channel the backend did not send. */
export const UNSPECIFIED_KEY = 'UNSPECIFIED';

export type ReportSourceName = 'sales' | 'deliveries' | 'persons' | 'products';

/** True for each source whose request failed, so "no data" can be told apart from "zero records". */
export type SourceFailures = Record<ReportSourceName, boolean>;

export const NO_FAILURES: SourceFailures = { sales: false, deliveries: false, persons: false, products: false };

/** A KPI is `null` when the source it depends on failed to load. */
export interface GeneralKpis {
  totalSales: number | null;
  /** Sum of `total` over PAID sales only. */
  revenue: number | null;
  pendingSales: number | null;
  cancelledSales: number | null;
  activeDeliveries: number | null;
  activePersons: number | null;
  activeProducts: number | null;
}

/** Sales-derived indicators; the whole block is `null` when the sales request failed. */
export interface SalesStatistics {
  byStatus: CategoryStat[];
  byPaymentMethod: CategoryStat[];
  byChannel: CategoryStat[];
  averageTicket: number;
  /** `null` when the product catalog failed, because names cannot be resolved. */
  topProducts: TopProduct[] | null;
}

/** One bucket of a grouped indicator: how many sales fall in it and how much they add up to. */
export interface CategoryStat {
  key: string;
  count: number;
  amount: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  quantity: number;
}

export interface ReportSources {
  sales: Sale[];
  deliveries: Delivery[];
  persons: Person[];
  products: Product[];
  failed: SourceFailures;
  /** Spanish names of the failed sources, for the warning banner. */
  failedSections: string[];
}
