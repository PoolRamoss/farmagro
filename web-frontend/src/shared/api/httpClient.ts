import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { toApiError } from './apiError';

/** Base URL of the Spring backend. Overridable with `VITE_API_BASE_URL`. */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

/** Base URL of the analytics backend (Flask). Overridable with `VITE_ANALYTICS_API_BASE_URL`. */
export const ANALYTICS_API_BASE_URL: string = import.meta.env.VITE_ANALYTICS_API_BASE_URL ?? '/api/v1/analytics';

const REQUEST_TIMEOUT_MS = 10_000;

/** Endpoints whose 401 means "wrong credentials", not "expired session". */
const AUTH_ENDPOINT_PREFIX = '/auth/';

type TokenProvider = () => string | null;
type SessionExpiredHandler = () => void;

let tokenProvider: TokenProvider = () => null;
let sessionExpiredHandler: SessionExpiredHandler = () => undefined;

/** Lets the auth feature supply the session token without coupling shared code to it. */
export function setAuthTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

/** Registers the single recovery path executed when the backend answers 401. */
export function setSessionExpiredHandler(handler: SessionExpiredHandler): void {
  sessionExpiredHandler = handler;
}

/**
 * Builds an Axios instance with the shared session token and error handling,
 * so every backend (functional and analytics) behaves the same for the UI.
 */
function createApiClient(baseURL: string): AxiosInstance {
  const client = axios.create({
    baseURL,
    timeout: REQUEST_TIMEOUT_MS,
    headers: { 'Content-Type': 'application/json' },
  });

  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = tokenProvider();
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const apiError = toApiError(error);
      const isAuthEndpoint = error.config?.url?.startsWith(AUTH_ENDPOINT_PREFIX) ?? false;
      if (apiError.kind === 'unauthorized' && !isAuthEndpoint) {
        sessionExpiredHandler();
      }
      return Promise.reject(apiError);
    },
  );

  return client;
}

/** Client of the functional Spring backend. */
export const httpClient = createApiClient(API_BASE_URL);

/** Client of the analytics backend (indicators for the admin panel). */
export const analyticsClient = createApiClient(ANALYTICS_API_BASE_URL);
