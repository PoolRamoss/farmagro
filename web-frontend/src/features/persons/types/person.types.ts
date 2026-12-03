import type { DocumentType } from '../../../shared/constants/documents';
import type { UserRole } from '../../../shared/constants/roles';
import type { CustomerProfile } from '../../auth/types/auth.types';

/** Mirrors `PersonDTO`. */
export interface Person {
  id: string;
  documentType: DocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  lastLogin?: string;
  status: boolean;
  createdAt?: string;
  updatedAt?: string;
  customer?: CustomerProfile;
}

/** Body sent to `POST /persons` and `PUT /persons/{id}`. */
export interface PersonRequest {
  documentType: DocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  avatarUrl?: string;
  customer?: { address: string; ubigeoId?: number };
}

