import type { ApiResource } from '../../../shared/api/apiResources';
import { httpClient } from '../../../shared/api/httpClient';
import { fetchAllPages } from '../../../shared/api/pagination';
import { pathSegment } from '../../../shared/api/path';
import {
  expectArray,
  expectRecord,
  isRecord,
  readBoolean,
  readOptionalNumber,
  readOptionalString,
  readString,
  readStringArray,
} from '../../../shared/api/responseGuards';
import { DOCUMENT_TYPE } from '../../../shared/constants/documents';
import { isSupplierDocumentType, type Supplier, type SupplierRequest } from '../types/supplier.types';

const RESOURCE: ApiResource = 'suppliers';

function toSupplier(value: unknown): Supplier | null {
  if (!isRecord(value)) return null;
  const id = readString(value, 'id');
  const businessName = readString(value, 'businessName');
  if (!id || !businessName) return null;
  const documentType = readString(value, 'documentType');
  return {
    id,
    businessName,
    documentType: isSupplierDocumentType(documentType) ? documentType : DOCUMENT_TYPE.ruc,
    documentNumber: readString(value, 'documentNumber'),
    contactName: readOptionalString(value, 'contactName'),
    phone: readString(value, 'phone'),
    email: readString(value, 'email'),
    address: readString(value, 'address'),
    ubigeoId: readOptionalNumber(value, 'ubigeoId'),
    productCategories: readStringArray(value, 'productCategories'),
    status: readBoolean(value, 'status', true),
  };
}

function toSupplierList(data: unknown): Supplier[] {
  return expectArray(data, RESOURCE).map(toSupplier).filter((supplier): supplier is Supplier => supplier !== null);
}

function toRequiredSupplier(data: unknown): Supplier {
  const supplier = toSupplier(expectRecord(data, RESOURCE));
  if (!supplier) throw new Error('El proveedor devuelto por el servidor está incompleto.');
  return supplier;
}

/**
 * Functional API client for suppliers (`/suppliers`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const supplierService = {
  /** Loads every supplier walking the paginated endpoint (the backend caps a page at 100). */
  getAll: (signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/suppliers', { params: { page, size }, signal }).then((r) => toSupplierList(r.data)),
    ),

  getByStatus: (active: boolean, signal?: AbortSignal) =>
    fetchAllPages((page, size) =>
      httpClient.get<unknown>('/suppliers/status', { params: { active, page, size }, signal })
        .then((r) => toSupplierList(r.data)),
    ),

  create: (request: SupplierRequest) =>
    httpClient.post<unknown>('/suppliers', request).then((r) => toRequiredSupplier(r.data)),

  update: (id: string, request: SupplierRequest) =>
    httpClient.put<unknown>(`/suppliers/${pathSegment(id)}`, request).then((r) => toRequiredSupplier(r.data)),

  deactivate: (id: string) => httpClient.patch(`/suppliers/${pathSegment(id)}/delete`).then(() => undefined),

  restore: (id: string) => httpClient.patch(`/suppliers/${pathSegment(id)}/restore`).then(() => undefined),
};
