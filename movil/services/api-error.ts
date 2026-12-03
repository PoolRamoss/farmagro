export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'validation'
  | 'conflict'
  | 'server'
  | 'invalid-response';

/** Single error type every service rejects with, so screens can branch on `kind`. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

export const DEFAULT_ERROR_MESSAGE = 'Ocurrió un error inesperado. Inténtalo de nuevo.';

export function isCancelledError(error: unknown): boolean {
  return error instanceof ApiError && error.kind === 'cancelled';
}

/** Message safe to show to the user for any thrown value. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return DEFAULT_ERROR_MESSAGE;
}
