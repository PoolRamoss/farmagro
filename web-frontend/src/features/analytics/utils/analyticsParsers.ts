import {
  expectRecord,
  expectRecordArray,
  readNumber,
  readString,
  type UnknownRecord,
} from '../../../shared/api/responseGuards';
import type { Distribution, Share, TransactionSummary } from '../types/analytics.types';

const RESOURCE = 'analytics';

/** Validates that an analytics response is an object before reading it. */
export function toRecord(data: unknown): UnknownRecord {
  return expectRecord(data, RESOURCE);
}

/**
 * Reads a list that the analytics API always sends, even when it is empty. A missing
 * list rejects with `invalid-response` instead of being drawn as "no data".
 */
export function readRequiredList(record: UnknownRecord, key: string): UnknownRecord[] {
  return expectRecordArray(record, key, RESOURCE);
}

function roundPercentage(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Reads a key that may come as a string or a number (e.g. ubigeo codes). */
export function readKey(record: UnknownRecord, key: string, fallback = 'UNKNOWN'): string {
  const value = record[key];
  if (typeof value === 'string' && value.trim()) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

/**
 * Builds a distribution from a list of rows. Percentages are taken from the
 * backend when present and recalculated otherwise, so every chart is consistent.
 */
export function toShares(rows: UnknownRecord[], keyField: string, totalField = 'total'): Distribution {
  const parsed = rows.map((row) => ({
    key: readKey(row, keyField),
    total: readNumber(row, totalField),
    percentage: readNumber(row, 'percentage', Number.NaN),
  }));
  const total = parsed.reduce((sum, item) => sum + item.total, 0);
  const items: Share[] = parsed.map((item) => ({
    ...item,
    percentage: Number.isFinite(item.percentage)
      ? item.percentage
      : total > 0 ? roundPercentage((item.total / total) * 100) : 0,
  }));
  return { total, items };
}

/** Reads `{ distribution: [...] }` responses. */
export function toDistribution(data: unknown, keyField: string, totalField = 'total'): Distribution {
  return toShares(readRequiredList(toRecord(data), 'distribution'), keyField, totalField);
}

/** Reads sales and purchases summaries, which share the same structure. */
export function toTransactionSummary(data: unknown, countField: 'total_sales' | 'total_orders'): TransactionSummary {
  const record = toRecord(data);
  return {
    count: readNumber(record, countField),
    totalAmount: readNumber(record, 'total_amount'),
    paidAmount: readNumber(record, 'paid_amount'),
    averageAmount: readNumber(record, 'avg_amount'),
    paid: readNumber(record, 'paid'),
    pending: readNumber(record, 'pending'),
    cancelled: readNumber(record, 'void'),
  };
}

export function readStringValue(record: UnknownRecord, key: string): string {
  return readString(record, key) || readKey(record, key, '');
}

/**
 * Reads a text field that the analytics API renamed: the current key first and then the key
 * that builds from before the rename still send, so the screens work with both builds.
 */
export function readRenamedString(record: UnknownRecord, key: string, previousKey: string): string {
  return readStringValue(record, key) || readStringValue(record, previousKey);
}

/** Number counterpart of `readRenamedString`. */
export function readRenamedNumber(record: UnknownRecord, key: string, previousKey: string): number {
  return readNumber(record, key, readNumber(record, previousKey));
}
