import { ApiError } from './apiError';
import { API_RESOURCE_LABELS, type ApiResource } from './apiResources';

export type UnknownRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function missingRequiredFields(resource: ApiResource): ApiError {
  return new ApiError('invalid-response', `La respuesta de ${API_RESOURCE_LABELS[resource]} no tiene los campos requeridos.`);
}

/** Ensures a successful response body is a list before the UI consumes it. */
export function expectArray(data: unknown, resource: ApiResource): unknown[] {
  if (!Array.isArray(data)) {
    throw new ApiError('invalid-response', `La respuesta de ${API_RESOURCE_LABELS[resource]} no tiene el formato esperado.`);
  }
  return data;
}

/** Ensures a successful response body is an object (not empty, not a list). */
export function expectRecord(data: unknown, resource: ApiResource): UnknownRecord {
  if (!isRecord(data)) {
    throw new ApiError('invalid-response', `La respuesta de ${API_RESOURCE_LABELS[resource]} llegó vacía o incompleta.`);
  }
  return data;
}

/** Validates every item of a list with a type guard, discarding malformed entries. */
export function parseList<T>(data: unknown, resource: ApiResource, guard: (item: unknown) => item is T): T[] {
  return expectArray(data, resource).filter(guard);
}

export function parseItem<T>(data: unknown, resource: ApiResource, guard: (item: unknown) => item is T): T {
  const record = expectRecord(data, resource);
  if (!guard(record)) {
    throw missingRequiredFields(resource);
  }
  return record;
}

export function readString(record: UnknownRecord, key: string, fallback = ''): string {
  const value = record[key];
  return typeof value === 'string' ? value : fallback;
}

export function readOptionalString(record: UnknownRecord, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value ? value : undefined;
}

/** Reads numbers that may arrive as JSON numbers or BigDecimal strings. */
export function readNumber(record: UnknownRecord, key: string, fallback = 0): number {
  const value = record[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return fallback;
}

export function readOptionalNumber(record: UnknownRecord, key: string): number | undefined {
  const value = record[key];
  if (value === null || value === undefined || value === '') return undefined;
  const parsed = readNumber(record, key, Number.NaN);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function readBoolean(record: UnknownRecord, key: string, fallback = false): boolean {
  const value = record[key];
  return typeof value === 'boolean' ? value : fallback;
}

export function readStringArray(record: UnknownRecord, key: string): string[] {
  const value = record[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

export function readRecordArray(record: UnknownRecord, key: string): UnknownRecord[] {
  const value = record[key];
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

/** Reads an amount the contract always sends: a missing or non-numeric value is an invalid response, not zero. */
export function expectNumber(record: UnknownRecord, key: string, resource: ApiResource): number {
  const value = readNumber(record, key, Number.NaN);
  if (Number.isNaN(value)) throw missingRequiredFields(resource);
  return value;
}

/** Builds a type guard for a closed set of string values (statuses, types, levels), without type casts. */
export function isOneOf<T extends string>(allowed: readonly T[]): (value: unknown) => value is T {
  return (value: unknown): value is T => allowed.some((item) => item === value);
}

/** Reads an optional value of a closed set: an absent or unknown value reads as `undefined`. */
export function readOneOf<T extends string>(
  record: UnknownRecord,
  key: string,
  isAllowed: (value: unknown) => value is T,
): T | undefined {
  const value = record[key];
  return isAllowed(value) ? value : undefined;
}

/** Reads a value the contract limits to a closed set (a status, a type): anything else is an invalid response. */
export function expectOneOf<T extends string>(
  record: UnknownRecord,
  key: string,
  isAllowed: (value: unknown) => value is T,
  resource: ApiResource,
): T {
  const value = record[key];
  if (!isAllowed(value)) throw missingRequiredFields(resource);
  return value;
}

/** Reads a list the contract always sends (possibly empty): a missing list is an invalid response, not "no data". */
export function expectRecordArray(record: UnknownRecord, key: string, resource: ApiResource): UnknownRecord[] {
  if (!Array.isArray(record[key])) {
    throw missingRequiredFields(resource);
  }
  return readRecordArray(record, key);
}

export function hasStringId(value: unknown, key = 'id'): value is UnknownRecord {
  return isRecord(value) && typeof value[key] === 'string' && value[key] !== '';
}
