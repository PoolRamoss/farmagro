import type { ProductFormValues } from '@/types/product.types';
import { FIELD_LIMITS, firstError, validators, type FieldErrors } from '@/utils/validators';

const MIN_CATEGORIES = 1;
const positivePrice = (value: string): string | undefined => {
  const price = Number(value.trim());
  return Number.isFinite(price) && price > 0 ? undefined : 'Ingresa un precio mayor a S/ 0.';
};

/** Mirrors ProductDTO validation (brand, description length and at least one category are required). */
export function validateProductForm(values: ProductFormValues, requirePrice = false): FieldErrors<ProductFormValues> {
  return {
    name: firstError(values.name, validators.required, validators.maxLength(FIELD_LIMITS.nameMax)),
    brand: firstError(values.brand, validators.required, validators.maxLength(FIELD_LIMITS.nameMax)),
    description: firstError(
      values.description,
      validators.required,
      validators.minLength(FIELD_LIMITS.productDescriptionMin),
      validators.maxLength(FIELD_LIMITS.productDescriptionMax),
    ),
    sanitaryRegistration: firstError(values.sanitaryRegistration, validators.maxLength(FIELD_LIMITS.sanitaryRegistrationMax)),
    imageUrl: firstError(values.imageUrl, validators.httpUrl, validators.maxLength(FIELD_LIMITS.imageUrlMax)),
    categories: values.categories.length < MIN_CATEGORIES ? 'Agrega al menos una categoría.' : undefined,
    price: requirePrice ? firstError(values.price, validators.required, positivePrice) : undefined,
  };
}
