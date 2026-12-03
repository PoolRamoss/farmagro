import { create } from 'zustand';
import { setAuthTokenProvider, setSessionExpiredHandler } from '../../../shared/api/httpClient';
import { authService } from '../services/authService';
import { sessionStorageService } from '../services/sessionStorage';
import type { AuthSession, AuthUser, RegisterRequest } from '../types/auth.types';

export type SessionEndReason = 'logout' | 'expired';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  /** True once the persisted session has been read (avoids redirect flashes). */
  initialized: boolean;
  loading: boolean;
  /** Why the last session ended; lets the login screen explain an expiry. */
  endReason: SessionEndReason | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (request: RegisterRequest) => Promise<AuthUser>;
  logout: () => void;
  expireSession: () => void;
  loadSession: () => void;
}

function startSession(session: AuthSession) {
  sessionStorageService.save(session);
  return { user: session.user, token: session.token, loading: false, endReason: null };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  initialized: false,
  loading: false,
  endReason: null,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const session = await authService.login(email, password);
      set(startSession(session));
      return session.user;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  register: async (request) => {
    set({ loading: true });
    try {
      const session = await authService.register(request);
      set(startSession(session));
      return session.user;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  logout: () => {
    sessionStorageService.clear();
    set({ user: null, token: null, endReason: 'logout' });
  },

  expireSession: () => {
    if (!get().user) return;
    sessionStorageService.clear();
    set({ user: null, token: null, endReason: 'expired' });
  },

  loadSession: () => {
    const session = sessionStorageService.load();
    set({ user: session?.user ?? null, token: session?.token ?? null, initialized: true });
  },
}));

setAuthTokenProvider(() => useAuthStore.getState().token);
setSessionExpiredHandler(() => useAuthStore.getState().expireSession());
