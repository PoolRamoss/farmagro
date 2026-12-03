export type SupplierDocumentType = 'RUC' | 'DNI' | 'CE';

export const SUPPLIER_DOCUMENT_TYPES: readonly SupplierDocumentType[] = ['RUC', 'DNI', 'CE'];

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
  active: boolean;
}

/** Payload for POST/PUT /suppliers. */
export interface SupplierRequest {
  documentType: SupplierDocumentType;
  documentNumber: string;
  businessName: string;
  contactName?: string;
  phone: string;
  email: string;
  address: string;
  ubigeoId: number;
  productCategories: string[];
}

export interface SupplierFormValues {
  documentType: SupplierDocumentType;
  documentNumber: string;
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  ubigeoId: string;
  productCategories: string[];
}
