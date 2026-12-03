import { ApiError } from '@/services/api-error';

export type UnknownRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Rejects a response body that is not a list instead of letting the UI crash on `.map`. */
export function expectArray(data: unknown, resourceLabel: string): unknown[] {
  if (!Array.isArray(data)) {
    throw new ApiError('invalid-response', `La respuesta de ${resourceLabel} no tiene el formato esperado.`);
  }
  return data;
}

/** Axios hands over '' for a 204 or an empty 200; a literal `null` body arrives as null. */
function isEmptyBody(data: unknown): boolean {
  return data === undefined || data === null || (typeof data === 'string' && data.trim() === '');
}

/**
 * For operations that must answer with an entity (login, get by id, create, update): an empty body and a malformed
 * one each fail with their own message. Operations that answer without a body (pay, cancel, deactivate, restore)
 * never read it, so for them an empty answer is the normal success.
 */
export function expectRecord(data: unknown, resourceLabel: string): UnknownRecord {
  if (isEmptyBody(data)) {
    throw new ApiError('invalid-response', `El servidor no devolvió los datos de ${resourceLabel}.`);
  }
  if (!isRecord(data)) {
    throw new ApiError('invalid-response', `La respuesta de ${resourceLabel} no tiene el formato esperado.`);
  }
  return data;
}

/** Parses every item and drops the malformed ones, so one bad record does not hide the whole list. */
export function parseList<T>(data: unknown, resourceLabel: string, parse: (item: UnknownRecord) => T | null): T[] {
  return expectArray(data, resourceLabel)
    .filter(isRecord)
    .map(parse)
    .filter((item): item is T => item !== null);
}

export function parseItem<T>(data: unknown, resourceLabel: string, parse: (item: UnknownRecord) => T | null): T {
  const parsed = parse(expectRecord(data, resourceLabel));
  if (parsed === null) {
    throw new ApiError('invalid-response', `La respuesta de ${resourceLabel} no tiene los campos requeridos.`);
  }
  return parsed;
}

export function readString(record: UnknownRecord, key: string, fallback = ''): string {
  const value = record[key];
  return typeof value === 'string' ? value : fallback;
}

export function readOptionalString(record: UnknownRecord, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** Reads numbers that may arrive as JSON numbers or as BigDecimal strings. */
export function readNumber(record: UnknownRecord, key: string, fallback = 0): number {
  const value = record[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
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
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}

export function readRecordArray(record: UnknownRecord, key: string): UnknownRecord[] {
  const value = record[key];
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

/** Narrows a string to one of the allowed enum values, or returns undefined. */
export function readEnum<T extends string>(record: UnknownRecord, key: string, allowed: readonly T[]): T | undefined {
  const value = record[key];
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}
