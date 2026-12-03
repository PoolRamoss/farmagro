import type { PersonDocumentType, Role } from './person.types';

export interface LoginRequest {
  email: string;
  password: string;
}

/** Payload for POST /auth/register; new accounts are always customers. */
export interface RegisterRequest {
  documentType: PersonDocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  password: string;
}

/** Validated result of a login or register call. */
export interface AuthResult {
  userId: string;
  fullName: string;
  role: Role;
  token: string;
}

/** Session persisted between app launches (the token itself lives in SecureStore). */
export interface StoredSession {
  userId: string;
  fullName: string;
  role: Role;
  issuedAt: number;
}
