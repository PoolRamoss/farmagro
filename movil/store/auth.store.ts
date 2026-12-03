import { create } from 'zustand';
import { SESSION_TTL_MS } from '@/constants/config';
import { registerSessionBridge } from '@/services/http-client';
import type { AuthResult, StoredSession } from '@/types/auth.types';
import { ROLES, type Role } from '@/types/person.types';
import { secureStorage } from '@/utils/secure-storage';
import { persistedSession } from '@/utils/storage';
import { isRecord, readEnum, readNumber, readOptionalString, readString } from '@/utils/response-guards';

export type SessionStatus = 'restoring' | 'authenticated' | 'anonymous';

interface AuthState {
  status: SessionStatus;
  userId: string;
  fullName: string;
  role: Role | null;
  token: string;
  /** True when the last session ended because the server rejected the token. */
  expired: boolean;
  restoreSession: () => Promise<void>;
  signIn: (result: AuthResult) => Promise<void>;
  signOut: () => Promise<void>;
  expireSession: () => Promise<void>;
}

const ANONYMOUS_STATE = { status: 'anonymous', userId: '', fullName: '', role: null, token: '' } as const;

/** Accepts a stored session only if it is well-formed and younger than SESSION_TTL_MS. */
export function parseStoredSession(value: unknown, now: number): StoredSession | null {
  if (!isRecord(value)) return null;
  const userId = readOptionalString(value, 'userId');
  const role = readEnum(value, 'role', ROLES);
  const issuedAt = readNumber(value, 'issuedAt', Number.NaN);
  if (!userId || !role || Number.isNaN(issuedAt)) return null;
  if (now - issuedAt > SESSION_TTL_MS || issuedAt > now) return null;
  return { userId, role, issuedAt, fullName: readString(value, 'fullName') };
}

async function clearPersistedSession(): Promise<void> {
  await Promise.allSettled([persistedSession.clear(), secureStorage.deleteToken()]);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ...ANONYMOUS_STATE,
  status: 'restoring',
  expired: false,

  restoreSession: async () => {
    const session = parseStoredSession(await persistedSession.read(), Date.now());
    const token = session ? await secureStorage.getToken() : null;
    if (!session || !token) {
      await clearPersistedSession();
      set({ ...ANONYMOUS_STATE });
      return;
    }
    set({ status: 'authenticated', userId: session.userId, fullName: session.fullName, role: session.role, token });
  },

  signIn: async (result) => {
    const session: StoredSession = {
      userId: result.userId,
      fullName: result.fullName,
      role: result.role,
      issuedAt: Date.now(),
    };
    await persistedSession.save(session);
    await secureStorage.saveToken(result.token);
    set({
      status: 'authenticated',
      userId: result.userId,
      fullName: result.fullName,
      role: result.role,
      token: result.token,
      expired: false,
    });
  },

  signOut: async () => {
    await clearPersistedSession();
    set({ ...ANONYMOUS_STATE, expired: false });
  },

  expireSession: async () => {
    if (get().status !== 'authenticated') return;
    await clearPersistedSession();
    set({ ...ANONYMOUS_STATE, expired: true });
  },
}));

registerSessionBridge(
  () => useAuthStore.getState().token,
  () => {
    void useAuthStore.getState().expireSession();
  },
);
