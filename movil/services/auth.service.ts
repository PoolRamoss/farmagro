import { httpClient } from './http-client';
import { ApiError } from './api-error';
import { ROLES } from '@/types/person.types';
import type { AuthResult, LoginRequest, RegisterRequest } from '@/types/auth.types';
import { expectRecord, readEnum, readOptionalString, readString } from '@/utils/response-guards';

const RESOURCE = 'autenticación';
const INVALID_CREDENTIALS_MESSAGE = 'Correo o contraseña incorrectos.';

function toAuthResult(data: unknown): AuthResult {
  const record = expectRecord(data, RESOURCE);
  const userId = readOptionalString(record, 'id');
  const role = readEnum(record, 'role', ROLES);
  if (!userId || !role) {
    throw new ApiError('invalid-response', 'La respuesta de autenticación no incluye el usuario o su rol.');
  }
  const fullName = `${readString(record, 'firstNames')} ${readString(record, 'lastNames')}`.trim();
  return { userId, role, fullName, token: readString(record, 'token') };
}

export const AuthService = {
  async login(credentials: LoginRequest): Promise<AuthResult> {
    try {
      const { data } = await httpClient.post<unknown>('/auth/login', credentials);
      return toAuthResult(data);
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'unauthorized') {
        throw new ApiError('unauthorized', INVALID_CREDENTIALS_MESSAGE, error.status);
      }
      throw error;
    }
  },

  async register(payload: RegisterRequest): Promise<AuthResult> {
    const { data } = await httpClient.post<unknown>('/auth/register', payload);
    return toAuthResult(data);
  },
};
