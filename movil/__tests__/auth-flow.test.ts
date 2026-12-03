import AsyncStorage from '@react-native-async-storage/async-storage';
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { SESSION_TTL_MS } from '@/constants/config';
import { ApiError } from '@/services/api-error';
import { AuthService } from '@/services/auth.service';
import { httpClient } from '@/services/http-client';
import { parseStoredSession, useAuthStore } from '@/store/auth.store';
import { secureStorage } from '@/utils/secure-storage';

type Adapter = (config: InternalAxiosRequestConfig) => Promise<unknown>;

const AUTH_RESPONSE = {
  id: 'PER001',
  documentType: 'DNI',
  documentNumber: '12345678',
  firstNames: 'Ana',
  lastNames: 'Torres',
  email: 'ana@farmagro.com',
  role: 'VEND',
  status: true,
  token: 'token-123',
};

function respondWith(status: number, data: unknown): Adapter {
  return async (config) => {
    const response = { status, statusText: '', data, headers: {}, config };
    if (status < 400) return response;
    throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response);
  };
}

const networkFailure: Adapter = async (config) => {
  throw new AxiosError('Network Error', 'ERR_NETWORK', config);
};

function useAdapter(adapter: Adapter) {
  httpClient.defaults.adapter = adapter as never;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  await secureStorage.deleteToken();
  useAuthStore.setState({ status: 'anonymous', userId: '', fullName: '', role: null, token: '', expired: false });
});

describe('login flow', () => {
  it('signs in, persists the session and sends the token on later requests', async () => {
    useAdapter(respondWith(200, AUTH_RESPONSE));
    const result = await AuthService.login({ email: 'ana@farmagro.com', password: 'secret1' });
    await useAuthStore.getState().signIn(result);

    expect(result).toEqual({ userId: 'PER001', fullName: 'Ana Torres', role: 'VEND', token: 'token-123' });
    expect(useAuthStore.getState()).toMatchObject({ status: 'authenticated', role: 'VEND', token: 'token-123' });
    expect(await secureStorage.getToken()).toBe('token-123');

    let sentAuthorization: unknown;
    useAdapter(async (config) => {
      sentAuthorization = AxiosHeaders.from(config.headers).get('Authorization');
      return { status: 200, statusText: '', data: [], headers: {}, config };
    });
    await httpClient.get('/products');
    expect(sentAuthorization).toBe('Bearer token-123');
  });

  it('restores a recent session after an app restart', async () => {
    useAdapter(respondWith(200, AUTH_RESPONSE));
    await useAuthStore.getState().signIn(await AuthService.login({ email: 'ana@farmagro.com', password: 'secret1' }));
    useAuthStore.setState({ status: 'restoring', userId: '', role: null, token: '' });

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState()).toMatchObject({ status: 'authenticated', userId: 'PER001', role: 'VEND' });
  });
});

describe('login errors', () => {
  it('reports wrong credentials without touching the session', async () => {
    useAdapter(respondWith(401, { message: 'Invalid credentials' }));

    await expect(AuthService.login({ email: 'ana@farmagro.com', password: 'bad' })).rejects.toMatchObject({
      kind: 'unauthorized',
      message: 'Correo o contraseña incorrectos.',
    });
    expect(useAuthStore.getState().status).toBe('anonymous');
    expect(await secureStorage.getToken()).toBeNull();
  });

  it('reports a network failure with a recoverable message', async () => {
    useAdapter(networkFailure);

    const failure = AuthService.login({ email: 'ana@farmagro.com', password: 'secret1' });

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ kind: 'network' });
  });

  it('rejects a login response without a valid role', async () => {
    useAdapter(respondWith(200, { ...AUTH_RESPONSE, role: 'ROOT' }));

    await expect(AuthService.login({ email: 'ana@farmagro.com', password: 'secret1' })).rejects.toMatchObject({
      kind: 'invalid-response',
    });
  });
});

describe('session expiry', () => {
  it('discards a stored session older than the TTL', () => {
    const now = Date.now();
    const stored = { userId: 'PER001', fullName: 'Ana', role: 'VEND', issuedAt: now - SESSION_TTL_MS - 1 };

    expect(parseStoredSession(stored, now)).toBeNull();
    expect(parseStoredSession({ ...stored, issuedAt: now }, now)).not.toBeNull();
    expect(parseStoredSession({ ...stored, role: 'ROOT', issuedAt: now }, now)).toBeNull();
  });

  it('signs the user out when the API answers 401 outside /auth', async () => {
    useAdapter(respondWith(200, AUTH_RESPONSE));
    await useAuthStore.getState().signIn(await AuthService.login({ email: 'ana@farmagro.com', password: 'secret1' }));

    useAdapter(respondWith(401, {}));
    await expect(httpClient.get('/sales')).rejects.toMatchObject({ kind: 'unauthorized' });
    await new Promise<void>((resolve) => setImmediate(() => resolve()));

    expect(useAuthStore.getState()).toMatchObject({ status: 'anonymous', expired: true, token: '' });
    expect(await secureStorage.getToken()).toBeNull();
  });

  it('clears both storages on sign-out', async () => {
    useAdapter(respondWith(200, AUTH_RESPONSE));
    await useAuthStore.getState().signIn(await AuthService.login({ email: 'ana@farmagro.com', password: 'secret1' }));

    await useAuthStore.getState().signOut();

    expect(useAuthStore.getState().status).toBe('anonymous');
    expect(await AsyncStorage.getItem('farmagro_session')).toBeNull();
    expect(await secureStorage.getToken()).toBeNull();
  });
});
