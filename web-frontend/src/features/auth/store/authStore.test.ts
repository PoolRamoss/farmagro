import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/authService';
import { sessionStorageService } from '../services/sessionStorage';
import type { AuthSession } from '../types/auth.types';
import { useAuthStore } from './authStore';

vi.mock('../services/authService', () => ({ authService: { login: vi.fn(), register: vi.fn() } }));

const SESSION: AuthSession = {
  user: { id: 'PER001', firstNames: 'Ana', lastNames: 'Quispe', email: 'ana@farmagro.pe', role: 'ADMIN', status: true },
  token: 'token-1',
};
const INITIAL_STATE = useAuthStore.getState();

describe('the session state stays coherent between the store, the browser storage and the screens', () => {
  beforeEach(() => {
    sessionStorageService.clear();
    useAuthStore.setState(INITIAL_STATE, true);
  });

  it('a login opens the session in the store and saves the same session in the browser', async () => {
    vi.mocked(authService.login).mockResolvedValue(SESSION);

    await useAuthStore.getState().login('ana@farmagro.pe', 'secret');

    expect(useAuthStore.getState()).toMatchObject({ user: SESSION.user, token: 'token-1', loading: false, endReason: null });
    expect(sessionStorageService.load()).toMatchObject({ user: { id: 'PER001', role: 'ADMIN' }, token: 'token-1' });
  });

  it('a rejected login leaves no session behind and stops loading', async () => {
    vi.mocked(authService.login).mockRejectedValue(new Error('Credenciales inválidas'));

    await expect(useAuthStore.getState().login('ana@farmagro.pe', 'bad')).rejects.toThrow('Credenciales inválidas');

    expect(useAuthStore.getState()).toMatchObject({ user: null, token: null, loading: false });
    expect(sessionStorageService.load()).toBeNull();
  });

  it('logout clears the store and the browser storage together and remembers why the session ended', () => {
    sessionStorageService.save(SESSION);
    useAuthStore.setState({ user: SESSION.user, token: SESSION.token });

    useAuthStore.getState().logout();

    expect(useAuthStore.getState()).toMatchObject({ user: null, token: null, endReason: 'logout' });
    expect(sessionStorageService.load()).toBeNull();
  });

  it('a 401 expires the session once: store and storage are cleared and the login screen can explain it', () => {
    sessionStorageService.save(SESSION);
    useAuthStore.setState({ user: SESSION.user, token: SESSION.token });

    useAuthStore.getState().expireSession();
    useAuthStore.getState().expireSession();

    expect(useAuthStore.getState()).toMatchObject({ user: null, token: null, endReason: 'expired' });
    expect(sessionStorageService.load()).toBeNull();
  });

  it('reloading the page restores the saved session and marks it as read, so private routes wait for it', () => {
    sessionStorageService.save(SESSION);
    expect(useAuthStore.getState().initialized).toBe(false);

    useAuthStore.getState().loadSession();

    expect(useAuthStore.getState()).toMatchObject({ user: { id: 'PER001' }, token: 'token-1', initialized: true });
  });
});
