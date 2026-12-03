import { isRecord, readString } from '../../../shared/api/responseGuards';
import { isUserRole } from '../../../shared/constants/roles';
import type { AuthSession } from '../types/auth.types';

const SESSION_KEY = 'farmagro_session';

function isStoredSession(value: unknown): value is AuthSession {
  if (!isRecord(value) || !isRecord(value.user)) return false;
  const user = value.user;
  return readString(user, 'id') !== '' && isUserRole(user.role) && readString(user, 'email') !== '';
}

/** Persists the session in localStorage; corrupted entries are discarded. */
export const sessionStorageService = {
  save(session: AuthSession): void {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  },

  load(): AuthSession | null {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isStoredSession(parsed)) return parsed;
    } catch {
      // Corrupted JSON: fall through and clear it.
    }
    localStorage.removeItem(SESSION_KEY);
    return null;
  },

  clear(): void {
    localStorage.removeItem(SESSION_KEY);
  },
};
