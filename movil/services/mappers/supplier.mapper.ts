import {
  SUPPLIER_DOCUMENT_TYPES,
  type Supplier,
  type SupplierFormValues,
  type SupplierRequest,
} from '@/types/supplier.types';
import {
  readBoolean,
  readEnum,
  readOptionalNumber,
  readOptionalString,
  readString,
  readStringArray,
  type UnknownRecord,
} from '@/utils/response-guards';

export function toSupplier(record: UnknownRecord): Supplier | null {
  const id = readOptionalString(record, 'id');
  const documentType = readEnum(record, 'documentType', SUPPLIER_DOCUMENT_TYPES);
  if (!id || !documentType) return null;
  return {
    id,
    documentType,
    documentNumber: readString(record, 'documentNumber'),
    businessName: readString(record, 'businessName'),
    contactName: readOptionalString(record, 'contactName'),
    phone: readString(record, 'phone'),
    email: readString(record, 'email'),
    address: readString(record, 'address'),
    ubigeoId: readOptionalNumber(record, 'ubigeoId'),
    productCategories: readStringArray(record, 'productCategories'),
    active: readBoolean(record, 'status', true),
  };
}

export const EMPTY_SUPPLIER_FORM: SupplierFormValues = {
  documentType: 'RUC',
  documentNumber: '',
  businessName: '',
  contactName: '',
  phone: '',
  email: '',
  address: '',
  ubigeoId: '',
  productCategories: [],
};

export function toSupplierFormValues(supplier: Supplier): SupplierFormValues {
  return {
    documentType: supplier.documentType,
    documentNumber: supplier.documentNumber,
    businessName: supplier.businessName,
    contactName: supplier.contactName ?? '',
    phone: supplier.phone,
    email: supplier.email,
    address: supplier.address,
    ubigeoId: supplier.ubigeoId ? String(supplier.ubigeoId) : '',
    productCategories: supplier.productCategories,
  };
}

export function toSupplierRequest(values: SupplierFormValues): SupplierRequest {
  return {
    documentType: values.documentType,
    documentNumber: values.documentNumber.trim(),
    businessName: values.businessName.trim(),
    contactName: values.contactName.trim() || undefined,
    phone: values.phone.trim(),
    email: values.email.trim(),
    address: values.address.trim(),
    ubigeoId: Number(values.ubigeoId),
    productCategories: values.productCategories,
  };
}
