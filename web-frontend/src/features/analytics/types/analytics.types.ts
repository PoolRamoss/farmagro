/**
 * Normalized analytics contracts. Services translate the analytics backend
 * payloads (snake_case; renamed keys are also read under their previous name)
 * into these English shapes.
 */

/** One slice of a distribution (e.g. a role, a channel or a status). */
export interface Share {
  key: string;
  total: number;
  percentage: number;
}

export interface Distribution {
  total: number;
  items: Share[];
}

/* ── Persons ─────────────────────────────────────────────── */
export interface ClientRetention {
  totalClients: number;
  activeClients: number;
  inactiveClients: number;
  retentionRate: number;
  churnRate: number;
}

export interface ClientsByLocation {
  withLocation: number;
  withoutLocation: number;
  items: Share[];
}

export interface RecentRegistrations {
  days: number;
  totalRegistered: number;
  byRole: Share[];
}

export type PersonStatusFilter = 'all' | 'active' | 'inactive';

/* ── Products ────────────────────────────────────────────── */
export interface LicenseKpi {
  total: number;
  licensedCount: number;
  unlicensedCount: number;
  licensedPercentage: number;
}

export interface CriticalStockItem {
  productId: string;
  product: string;
  presentation: string;
  stock: number;
  threshold: number;
}

export interface CriticalStock {
  threshold: number;
  totalCritical: number;
  items: CriticalStockItem[];
}

export type TrafficLight = 'RED' | 'ORANGE' | 'YELLOW';

export interface ExpiringLot {
  productId: string;
  product: string;
  batch: string;
  stock: number;
  expires: string;
  daysRemaining: number;
  trafficLight: TrafficLight;
}

export interface ExpiringLots {
  daysLimit: number;
  summary: Record<TrafficLight, number>;
  lots: ExpiringLot[];
}

export interface CategoryValue {
  category: string;
  value: number;
}

export interface StockValue {
  totalValue: number;
  byCategory: CategoryValue[];
}

/* ── Suppliers ───────────────────────────────────────────── */
export interface ActiveRatio {
  total: number;
  active: number;
  inactive: number;
  retentionRate: number;
  churnRate: number;
}

export interface RecentSuppliers {
  days: number;
  totalRegistered: number;
  active: number;
  inactive: number;
}

export interface SupplierVariety {
  id: string;
  companyName: string;
  documentType: string;
  documentNumber: string;
  categoryCount: number;
  categories: string[];
  active: boolean;
}

/* ── Sales & purchases ───────────────────────────────────── */
/** Sales/purchases summary: `count` and `totalAmount` exclude cancelled rows; `paidAmount` is PAID only. */
export interface TransactionSummary {
  count: number;
  totalAmount: number;
  paidAmount: number;
  averageAmount: number;
  paid: number;
  pending: number;
  cancelled: number;
}

export interface DateRange {
  from: string;
  to: string;
}

export interface ProductSales {
  productId: string;
  totalUnits: number;
  totalAmount: number;
}

export interface SupplierPurchases {
  supplierId: string;
  totalOrders: number;
  totalAmount: number;
}

/* ── Deliveries ──────────────────────────────────────────── */
export interface DeliverySummary {
  total: number;
  delivered: number;
  pending: number;
  onTheWay: number;
  cancelled: number;
  deliveryRate: number;
}

export interface DeliveryFulfillment {
  totalDelivered: number;
  onTimeRate: number;
  averageDelayDays: number;
}

export interface LateDelivery {
  idDelivery: number;
  invoiceNumber: string;
  department: string;
  district: string;
  status: string;
  scheduledDate: string;
  daysLate: number;
}

export interface DepartmentAmount {
  department: string;
  amount: number;
}

export interface DeliveredValue {
  totalAmount: number;
  byDepartment: DepartmentAmount[];
}
