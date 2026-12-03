/**
 * Shared status contract for sales and purchases (backend pattern `^(PAID|PENDING|CANCELLED)$`).
 */
export const TRANSACTION_STATUSES = ['PAID', 'PENDING', 'CANCELLED'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

/** Named access to each status, so consumers never repeat the raw strings. */
export const TRANSACTION_STATUS = {
  paid: 'PAID',
  pending: 'PENDING',
  cancelled: 'CANCELLED',
} as const satisfies Record<string, TransactionStatus>;

export interface StatusAppearance {
  label: string;
  background: string;
  color: string;
}

export const TRANSACTION_STATUS_CONFIG: Record<TransactionStatus, StatusAppearance> = {
  PAID: { label: 'Pagado', background: '#dcfce7', color: '#16a34a' },
  PENDING: { label: 'Pendiente', background: '#fef9c3', color: '#ca8a04' },
  CANCELLED: { label: 'Anulado', background: '#fee2e2', color: '#dc2626' },
};

export function isTransactionStatus(value: unknown): value is TransactionStatus {
  return typeof value === 'string' && (TRANSACTION_STATUSES as readonly string[]).includes(value);
}

export const ACTIVE_STATUS_APPEARANCE: Record<'active' | 'inactive', StatusAppearance> = {
  active: { label: 'Activo', background: '#dcfce7', color: '#16a34a' },
  inactive: { label: 'Inactivo', background: '#fef9c3', color: '#ca8a04' },
};

export type RecordStatusFilter = 'all' | 'active' | 'inactive';

/** Status filter options, in display order (Todos / Activos / Inactivos). */
export const RECORD_STATUS_FILTERS: readonly RecordStatusFilter[] = ['all', 'active', 'inactive'];

export const RECORD_STATUS_FILTER_LABELS: Record<RecordStatusFilter, string> = {
  all: 'Todos',
  active: 'Activos',
  inactive: 'Inactivos',
};

export function isRecordStatusFilter(value: unknown): value is RecordStatusFilter {
  return typeof value === 'string' && (RECORD_STATUS_FILTERS as readonly string[]).includes(value);
}
