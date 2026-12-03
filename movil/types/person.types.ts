/** Role codes exactly as the backend serializes them. */
export type Role = 'ADMIN' | 'VEND' | 'ALMAC' | 'DELIV' | 'CLIENT';

export const ROLES: readonly Role[] = ['ADMIN', 'VEND', 'ALMAC', 'DELIV', 'CLIENT'];

export type PersonDocumentType = 'DNI' | 'CE' | 'RUC' | 'PAS';

export const PERSON_DOCUMENT_TYPES: readonly PersonDocumentType[] = ['DNI', 'CE', 'RUC', 'PAS'];

export type StatusFilter = 'active' | 'inactive' | 'all';

export interface CustomerProfile {
  address: string;
  ubigeoId?: number;
}

export interface Person {
  id: string;
  documentType: PersonDocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  active: boolean;
  lastLogin?: string;
  customer?: CustomerProfile;
}

/** Payload for POST/PUT /persons. */
export interface PersonRequest {
  documentType: PersonDocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  role: Role;
  passwordHash?: string;
  avatarUrl?: string;
  customer?: { address: string; ubigeoId: number };
}

/** Editable values of the person form, before they become a PersonRequest. */
export interface PersonFormValues {
  documentType: PersonDocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  role: Role;
  password: string;
  address: string;
  ubigeoId: string;
}
