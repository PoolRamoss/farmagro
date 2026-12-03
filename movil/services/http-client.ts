import axios, { type AxiosError } from 'axios';
import { API_TIMEOUT_MS, BASE_URL } from '@/constants/config';
import { ApiError, DEFAULT_ERROR_MESSAGE, type ApiErrorKind } from './api-error';
import { isRecord } from '@/utils/response-guards';

/** The single Axios instance; every service builds its URLs on top of it. */
export const httpClient = axios.create({
  baseURL: BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

type TokenProvider = () => string;
type UnauthorizedHandler = () => void;

// The auth store registers these at startup; importing the store here would create a require cycle.
let tokenProvider: TokenProvider = () => '';
let unauthorizedHandler: UnauthorizedHandler = () => undefined;

export function registerSessionBridge(provideToken: TokenProvider, onUnauthorized: UnauthorizedHandler): void {
  tokenProvider = provideToken;
  unauthorizedHandler = onUnauthorized;
}

const AUTH_PATH_PREFIX = '/auth/';

const STATUS_KINDS: Record<number, ApiErrorKind> = {
  400: 'validation',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not-found',
  409: 'conflict',
  422: 'validation',
};

const KIND_MESSAGES: Record<ApiErrorKind, string> = {
  network: 'No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.',
  timeout: 'El servidor tardó demasiado en responder. Inténtalo de nuevo.',
  cancelled: 'La solicitud fue cancelada.',
  unauthorized: 'Tu sesión expiró. Vuelve a iniciar sesión.',
  forbidden: 'No tienes permiso para realizar esta acción.',
  'not-found': 'El recurso solicitado no existe.',
  validation: 'Los datos enviados no son válidos.',
  conflict: 'El registro ya existe o entra en conflicto con otro.',
  server: 'El servidor tuvo un problema. Inténtalo más tarde.',
  'invalid-response': 'El servidor respondió con un formato inesperado.',
};

function readServerMessage(data: unknown): string | undefined {
  if (!isRecord(data)) return undefined;
  const message = data.message;
  return typeof message === 'string' && message.trim() !== '' ? message : undefined;
}

function resolveKind(error: AxiosError): ApiErrorKind {
  if (axios.isCancel(error)) return 'cancelled';
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return 'timeout';
  const status = error.response?.status;
  if (status === undefined) return 'network';
  return STATUS_KINDS[status] ?? 'server';
}

/** Converts any Axios failure into an ApiError with a user-facing Spanish message. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!axios.isAxiosError(error)) {
    return axios.isCancel(error) ? new ApiError('cancelled', KIND_MESSAGES.cancelled) : new ApiError('server', DEFAULT_ERROR_MESSAGE);
  }
  const kind = resolveKind(error);
  const serverMessage = kind === 'validation' || kind === 'conflict' ? readServerMessage(error.response?.data) : undefined;
  return new ApiError(kind, serverMessage ?? KIND_MESSAGES[kind], error.response?.status);
}

httpClient.interceptors.request.use((config) => {
  const token = tokenProvider();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    const requestUrl = axios.isAxiosError(error) ? (error.config?.url ?? '') : '';
    // A 401 on login means wrong credentials, not an expired session.
    if (apiError.kind === 'unauthorized' && !requestUrl.startsWith(AUTH_PATH_PREFIX)) {
      unauthorizedHandler();
    }
    return Promise.reject(apiError);
  },
);
