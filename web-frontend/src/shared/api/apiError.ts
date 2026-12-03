import axios from 'axios';

export type ApiErrorKind =
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'validation'
  | 'server'
  | 'network'
  | 'invalid-response'
  | 'cancelled';

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  unauthorized: 'Tu sesión expiró. Inicia sesión nuevamente.',
  forbidden: 'No tienes permisos para realizar esta acción.',
  'not-found': 'El recurso solicitado no existe.',
  validation: 'Revisa los datos enviados.',
  server: 'El servidor no pudo completar la operación. Intenta nuevamente.',
  network: 'No se pudo conectar con el servidor. Verifica tu conexión.',
  'invalid-response': 'El servidor devolvió una respuesta inesperada.',
  cancelled: 'La solicitud fue cancelada.',
};

/** Normalized error raised by every HTTP call of the application. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message?: string, status?: number) {
    super(message || DEFAULT_MESSAGES[kind]);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 400 || status === 409 || status === 422) return 'validation';
  return 'server';
}

function extractServerMessage(data: unknown): string | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  const record = data as Record<string, unknown>;
  const candidate = record.message ?? record.error ?? record.detail;
  return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : undefined;
}

/**
 * Converts any thrown value (Axios error, ApiError, Error) into an ApiError.
 * Server validation messages are preserved; internal stack data is never exposed.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (axios.isCancel(error)) return new ApiError('cancelled');

  if (axios.isAxiosError(error)) {
    if (!error.response) return new ApiError('network');
    const { status, data } = error.response;
    const kind = kindFromStatus(status);
    const serverMessage = kind === 'server' ? undefined : extractServerMessage(data);
    return new ApiError(kind, serverMessage, status);
  }

  return new ApiError('server', error instanceof Error ? error.message : undefined);
}

export function isCancelledError(error: unknown): boolean {
  return axios.isCancel(error) || (error instanceof ApiError && error.kind === 'cancelled');
}

export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
