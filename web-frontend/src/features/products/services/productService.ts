import type { ApiResource } from '../../../shared/api/apiResources';
import { httpClient } from '../../../shared/api/httpClient';
import { fetchAllPages } from '../../../shared/api/pagination';
import { pathSegment } from '../../../shared/api/path';
import {
  expectArray,
  expectRecord,
  isOneOf,
  isRecord,
  readBoolean,
  readOneOf,
  readOptionalString,
  readRecordArray,
  readString,
  readStringArray,
} from '../../../shared/api/responseGuards';
import type { Product, ProductPresentation, ProductRequest, ToxicityLevel } from '../types/product.types';
import { readPrice, toPresentation } from '../utils/productPresentation';

const RESOURCE: ApiResource = 'products';
const isToxicityLevel = isOneOf<ToxicityLevel>(['I', 'II', 'III', 'IV']);

export function toProduct(value: unknown): Product | null {
  if (!isRecord(value)) return null;
  const id = readString(value, 'id');
  const name = readString(value, 'name');
  if (!id || !name) return null;
  const presentations = Array.isArray(value.presentations)
    ? value.presentations.map(toPresentation).filter((item): item is ProductPresentation => item !== null)
    : [];
  return {
    id,
    name,
    brand: readString(value, 'brand'),
    sanitaryRegistration: readOptionalString(value, 'sanitaryRegistration'),
    description: readString(value, 'description'),
    activeIngredient: readOptionalString(value, 'activeIngredient'),
    toxicityLevel: readOneOf(value, 'toxicityLevel', isToxicityLevel),
    requiresLicense: readBoolean(value, 'requiresLicense'),
    categories: readStringArray(value, 'categories'),
    imageUrl: readOptionalString(value, 'imageUrl'),
    presentations,
    presentationRecords: readRecordArray(value, 'presentations'),
    price: readPrice(value),
    skuCode: readOptionalString(value, 'skuCode'),
    status: readBoolean(value, 'status', true),
  };
}

function toProductList(data: unknown): Product[] {
  return expectArray(data, RESOURCE).map(toProduct).filter((product): product is Product => product !== null);
}

function toRequiredProduct(data: unknown): Product {
  const product = toProduct(expectRecord(data, RESOURCE));
  if (!product) throw new Error('El producto devuelto por el servidor está incompleto.');
  return product;
}

/**
 * Functional API client for products (`/products`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const productService = {
  /** Loads the whole catalog walking the paginated endpoint (the backend caps a page at 100). */
  getAll: (signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/products', { params: { page, size }, signal }).then((r) => toProductList(r.data)),
    ),

  getActive: (signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/products/active', { params: { page, size }, signal }).then((r) => toProductList(r.data)),
    ),

  create: (request: ProductRequest) =>
    httpClient.post<unknown>('/products', request).then((r) => toRequiredProduct(r.data)),

  update: (id: string, request: ProductRequest) =>
    httpClient.put<unknown>(`/products/${pathSegment(id)}`, request).then((r) => toRequiredProduct(r.data)),

  /** Sends the picture picked on the computer; the backend stores it and returns the product with its new `imageUrl`. */
  uploadImage: (id: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return httpClient
      .post<unknown>(`/products/${pathSegment(id)}/image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => toRequiredProduct(r.data));
  },

  removeImage: (id: string) => httpClient.delete<unknown>(`/products/${pathSegment(id)}/image`).then((r) => toRequiredProduct(r.data)),

  deactivate: (id: string) => httpClient.patch(`/products/${pathSegment(id)}/delete`).then(() => undefined),

  restore: (id: string) => httpClient.patch(`/products/${pathSegment(id)}/restore`).then(() => undefined),
};
