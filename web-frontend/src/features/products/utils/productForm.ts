import type { Product, ProductRequest } from '../types/product.types';
import { getPresentationLabel, getPrimaryPresentation, getProductPrice } from './productPresentation';

export const MIN_DESCRIPTION_LENGTH = 10;
export const DEFAULT_PRESENTATION_LABEL = 'Unidad 1L';

export interface ProductFormValues {
  name: string;
  brand: string;
  category: string;
  skuCode: string;
  presentationLabel: string;
  price: string;
  description: string;
  sanitaryRegistration: string;
}

export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>;

export function toProductFormValues(product: Product | null): ProductFormValues {
  if (!product) {
    return {
      name: '', brand: '', category: '', skuCode: '', presentationLabel: DEFAULT_PRESENTATION_LABEL, price: '', description: '',
      sanitaryRegistration: '',
    };
  }
  const price = getProductPrice(product);
  return {
    name: product.name,
    brand: product.brand,
    category: product.categories[0] ?? '',
    skuCode: product.skuCode ?? '',
    presentationLabel: getPresentationLabel(product) || DEFAULT_PRESENTATION_LABEL,
    price: price === null ? '' : String(price),
    description: product.description,
    sanitaryRegistration: product.sanitaryRegistration ?? '',
  };
}

export function validateProductField(field: keyof ProductFormValues, values: ProductFormValues): string {
  switch (field) {
    case 'name':
      return values.name.trim() ? '' : 'Ingresa el nombre comercial.';
    case 'brand':
      return values.brand.trim() ? '' : 'Ingresa la marca.';
    case 'category':
      return values.category ? '' : 'Selecciona una categoría.';
    case 'price': {
      const price = Number(values.price);
      return values.price.trim() && Number.isFinite(price) && price > 0 ? '' : 'El precio debe ser mayor a 0.';
    }
    case 'description':
      return values.description.trim().length >= MIN_DESCRIPTION_LENGTH
        ? ''
        : `La descripción debe tener al menos ${MIN_DESCRIPTION_LENGTH} caracteres.`;
    default:
      return '';
  }
}

const VALIDATED_FIELDS: Array<keyof ProductFormValues> = ['name', 'brand', 'category', 'price', 'description'];

export function validateProductForm(values: ProductFormValues): ProductFormErrors {
  const errors: ProductFormErrors = {};
  for (const field of VALIDATED_FIELDS) {
    const message = validateProductField(field, values);
    if (message) errors[field] = message;
  }
  return errors;
}

/**
 * Builds the payload. When editing, every stored presentation is sent back exactly as it came
 * from the API and only the primary one gets the new label and sale price (stock and batches are
 * always kept by the backend); fields the form does not show are left out so the backend keeps
 * them. When creating, the backend generates the default presentation from `price`.
 */
export function toProductRequest(values: ProductFormValues, product: Product | null): ProductRequest {
  const price = Number(values.price);
  const primaryId = product ? getPrimaryPresentation(product)?._id : undefined;
  const label = values.presentationLabel.trim() || DEFAULT_PRESENTATION_LABEL;
  const registration = values.sanitaryRegistration.trim();
  return {
    name: values.name.trim(),
    brand: values.brand.trim(),
    description: values.description.trim(),
    categories: [values.category],
    skuCode: values.skuCode.trim() || undefined,
    sanitaryRegistration: product ? registration : registration || undefined,
    price,
    presentations: product && primaryId
      ? (product.presentationRecords ?? []).map((record) =>
        (record._id === primaryId ? { ...record, label, sale_price: price } : { ...record }))
      : undefined,
  };
}
