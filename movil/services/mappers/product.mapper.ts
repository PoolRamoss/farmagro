import { resolveImageUrl, toStoredImageUrl } from '@/utils/image-url';
import {
  TOXICITY_LEVELS,
  type Batch,
  type Presentation,
  type Product,
  type ProductFormValues,
  type ProductRequest,
} from '@/types/product.types';
import {
  isRecord,
  readBoolean,
  readEnum,
  readNumber,
  readOptionalNumber,
  readOptionalString,
  readRecordArray,
  readString,
  readStringArray,
  type UnknownRecord,
} from '@/utils/response-guards';

// Presentations are raw Mongo maps, so their keys are snake_case (`_id`, `sale_price`, `batches[]._id`).
const MONGO_ID_KEY = '_id';
const FALLBACK_ID_KEY = 'id';

function readMongoId(record: UnknownRecord): string | undefined {
  return readOptionalString(record, MONGO_ID_KEY) ?? readOptionalString(record, FALLBACK_ID_KEY);
}

function toBatch(record: UnknownRecord): Batch | null {
  const id = readMongoId(record);
  if (!id) return null;
  return {
    id,
    batchNumber: readString(record, 'batch_number', id),
    stock: readNumber(record, 'batch_stock'),
    expirationDate: readOptionalString(record, 'expiration_date'),
    active: readBoolean(record, 'status', true),
  };
}

function toPresentation(record: UnknownRecord): Presentation | null {
  const id = readMongoId(record);
  if (!id) return null;
  const unit = isRecord(record.unit_of_measure) ? record.unit_of_measure : undefined;
  return {
    id,
    label: readString(record, 'label', id),
    unitAbbreviation: unit ? readOptionalString(unit, 'abbreviation') : undefined,
    salePrice: readNumber(record, 'sale_price'),
    currentStock: readNumber(record, 'current_stock'),
    active: readBoolean(record, 'status', true),
    batches: readRecordArray(record, 'batches')
      .map(toBatch)
      .filter((batch): batch is Batch => batch !== null),
  };
}

export function toProduct(record: UnknownRecord): Product | null {
  const id = readOptionalString(record, 'id');
  if (!id) return null;
  const presentationRecords = readRecordArray(record, 'presentations');
  return {
    id,
    name: readString(record, 'name'),
    brand: readOptionalString(record, 'brand'),
    sanitaryRegistration: readOptionalString(record, 'sanitaryRegistration'),
    description: readOptionalString(record, 'description'),
    activeIngredient: readOptionalString(record, 'activeIngredient'),
    toxicityLevel: readEnum(record, 'toxicityLevel', TOXICITY_LEVELS),
    requiresLicense: readBoolean(record, 'requiresLicense'),
    categories: readStringArray(record, 'categories'),
    imageUrl: resolveImageUrl(readOptionalString(record, 'imageUrl')),
    price: readOptionalNumber(record, 'price'),
    active: readBoolean(record, 'status', true),
    presentations: presentationRecords.map(toPresentation).filter((item): item is Presentation => item !== null),
    presentationRecords,
  };
}

function getPrimaryPresentation(product: Product): Presentation | undefined {
  return product.presentations.find((presentation) => presentation.active) ?? product.presentations[0];
}

/** Catalog price: explicit product price first, then the primary presentation price. */
export function getProductPrice(product: Product): number | undefined {
  if (product.price !== undefined && product.price > 0) return product.price;
  const salePrice = getPrimaryPresentation(product)?.salePrice;
  return salePrice !== undefined && salePrice > 0 ? salePrice : undefined;
}

export function getTotalStock(product: Product): number {
  return product.presentations.reduce((sum, presentation) => sum + presentation.currentStock, 0);
}

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: '',
  brand: '',
  sanitaryRegistration: '',
  description: '',
  activeIngredient: '',
  toxicityLevel: 'IV',
  requiresLicense: false,
  categories: [],
  imageUrl: '',
  price: '',
};

export function toProductFormValues(product: Product): ProductFormValues {
  return {
    name: product.name,
    brand: product.brand ?? '',
    sanitaryRegistration: product.sanitaryRegistration ?? '',
    description: product.description ?? '',
    activeIngredient: product.activeIngredient ?? '',
    toxicityLevel: product.toxicityLevel ?? EMPTY_PRODUCT_FORM.toxicityLevel,
    requiresLicense: product.requiresLicense,
    categories: product.categories,
    imageUrl: product.imageUrl ?? '',
    price: product.price !== undefined ? String(product.price) : '',
  };
}

const optionalText = (value: string): string | undefined => value.trim() || undefined;

/** Builds the API payload, keeping existing presentations untouched on update. */
export function toProductRequest(values: ProductFormValues, existing?: Product): ProductRequest {
  return {
    name: values.name.trim(),
    brand: values.brand.trim(),
    sanitaryRegistration: optionalText(values.sanitaryRegistration),
    description: values.description.trim(),
    activeIngredient: optionalText(values.activeIngredient),
    toxicityLevel: values.toxicityLevel,
    requiresLicense: values.requiresLicense,
    categories: values.categories,
    imageUrl: toStoredImageUrl(optionalText(values.imageUrl)),
    price: values.price.trim() ? Number(values.price.trim()) : undefined,
    presentations: existing?.presentationRecords,
  };
}
