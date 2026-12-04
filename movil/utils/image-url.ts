import { BASE_URL } from '@/constants/config';

/** Pictures uploaded from the admin panel are stored by the backend under this path, not as full URLs. */
const UPLOADS_PREFIX = '/uploads/';

/** Where the backend (or the web proxy in front of it) is: the API address without its /api/v1 path. */
export const API_ORIGIN = BASE_URL.replace(/\/api\/v1\/?$/, '');

/**
 * Full address of a product picture. Uploaded pictures arrive as "/uploads/..." and a phone has no host to
 * resolve them against, so they are completed with the API origin; external URLs are left as they are.
 */
export function resolveImageUrl(url: string | undefined, origin: string = API_ORIGIN): string | undefined {
  if (!url) return url;
  return url.startsWith(UPLOADS_PREFIX) ? `${origin}${url}` : url;
}

/** Inverse of `resolveImageUrl`: what is sent back to the API, so saved data never depends on the host used to read it. */
export function toStoredImageUrl(url: string | undefined, origin: string = API_ORIGIN): string | undefined {
  if (!url) return url;
  const uploads = `${origin}${UPLOADS_PREFIX}`;
  return url.startsWith(uploads) ? url.slice(origin.length) : url;
}
