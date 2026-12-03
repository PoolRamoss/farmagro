import type { DocumentType } from '../../../shared/constants/documents';
import type { UserRole } from '../../../shared/constants/roles';

/** Mirrors `CustomerDTO` embedded in persons and auth responses. */
export interface CustomerProfile {
  address?: string;
  ubigeoId?: number;
}

/** Authenticated user built from `AuthResponseDTO`. */
export interface AuthUser {
  id: string;
  documentType?: DocumentType;
  documentNumber?: string;
  firstNames: string;
  lastNames: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: boolean;
  customer?: CustomerProfile;
}

export interface AuthSession {
  user: AuthUser;
  token: string | null;
}

/** Body of `POST /auth/register` (`RegisterRequestDTO`). */
export interface RegisterRequest {
  documentType: DocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone?: string;
  email: string;
  password: string;
  address?: string;
  ubigeoId?: number;
}
