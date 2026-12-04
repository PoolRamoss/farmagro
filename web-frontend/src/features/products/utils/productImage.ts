/** Formats and size the backend accepts for a product picture (it re-checks the real format of the file). */
export const PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const PRODUCT_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/** What the user decided about the picture while editing: pick a new file or take the current one away. */
export type ProductImageChange = { kind: 'upload'; file: File } | { kind: 'remove' };

/** Message explaining why a file cannot be a product picture, or null when it can. */
export function validateProductImage(file: File): string | null {
  if (!(PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type)) return 'La imagen debe ser JPG, PNG o WebP.';
  if (file.size > PRODUCT_IMAGE_MAX_BYTES) return 'La imagen no puede superar los 2 MB.';
  if (file.size === 0) return 'El archivo de la imagen está vacío.';
  return null;
}
