import { ApiError } from './apiError';

/** Encodes a dynamic route segment and rejects missing identifiers before the request is built. */
export function pathSegment(value: string | number | null | undefined, name = 'identificador'): string {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new ApiError('validation', `Falta el ${name} para completar la solicitud.`);
  }
  return encodeURIComponent(String(value).trim());
}
