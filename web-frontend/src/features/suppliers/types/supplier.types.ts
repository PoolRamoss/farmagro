import { DOCUMENT_TYPE } from '../../../shared/constants/documents';

/** Documents a supplier can register with (`SupplierDTO.documentType`), taken from the shared document codes. */
export const SUPPLIER_DOCUMENT_TYPES = [DOCUMENT_TYPE.ruc, DOCUMENT_TYPE.dni, DOCUMENT_TYPE.foreignerCard] as const;
export type SupplierDocumentType = (typeof SUPPLIER_DOCUMENT_TYPES)[number];

export function isSupplierDocumentType(value: unknown): value is SupplierDocumentType {
  return typeof value === 'string' && (SUPPLIER_DOCUMENT_TYPES as readonly string[]).includes(value);
}

/** Mirrors `SupplierDTO`. */
export interface Supplier {
  id: string;
  documentType: SupplierDocumentType;
  documentNumber: string;
  businessName: string;
  contactName?: string;
  phone: string;
  email: string;
  address: string;
  ubigeoId?: number;
  productCategories: string[];
  status: boolean;
}

export type SupplierRequest = Omit<Supplier, 'id' | 'status'>;
