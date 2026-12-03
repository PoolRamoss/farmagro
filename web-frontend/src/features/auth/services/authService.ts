import { ApiError } from '../../../shared/api/apiError';
import { httpClient } from '../../../shared/api/httpClient';
import {
  expectRecord,
  isRecord,
  readBoolean,
  readOneOf,
  readOptionalNumber,
  readOptionalString,
  readString,
} from '../../../shared/api/responseGuards';
import { isDocumentType } from '../../../shared/constants/documents';
import { isUserRole } from '../../../shared/constants/roles';
import type { AuthSession, AuthUser, RegisterRequest } from '../types/auth.types';

/** Validates `AuthResponseDTO` before it becomes the trusted session. */
export function toAuthSession(data: unknown): AuthSession {
  const record = expectRecord(data, 'auth');
  const id = readString(record, 'id');
  const role = record.role;
  if (!id || !isUserRole(role)) {
    throw new ApiError('invalid-response', 'La respuesta de autenticación no contiene un usuario válido.');
  }

  const customer = isRecord(record.customer)
    ? {
        address: readOptionalString(record.customer, 'address'),
        ubigeoId: readOptionalNumber(record.customer, 'ubigeoId'),
      }
    : undefined;

  const user: AuthUser = {
    id,
    role,
    documentType: readOneOf(record, 'documentType', isDocumentType),
    documentNumber: readOptionalString(record, 'documentNumber'),
    firstNames: readString(record, 'firstNames'),
    lastNames: readString(record, 'lastNames'),
    email: readString(record, 'email'),
    phone: readOptionalString(record, 'phone'),
    status: readBoolean(record, 'status', true),
    customer,
  };

  return { user, token: readOptionalString(record, 'token') ?? null };
}

/**
 * Functional API client for authentication (`/auth`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const authService = {
  /** `POST /auth/login` — validates email and password against the backend. */
  login: (email: string, password: string) =>
    httpClient.post<unknown>('/auth/login', { email, password }).then((response) => toAuthSession(response.data)),

  /** `POST /auth/register` — registers a store customer and opens their session. */
  register: (request: RegisterRequest) =>
    httpClient.post<unknown>('/auth/register', request).then((response) => toAuthSession(response.data)),
};
