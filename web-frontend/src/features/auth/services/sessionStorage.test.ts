import { afterEach, describe, expect, it } from 'vitest';
import type { AuthSession } from '../types/auth.types';
import { sessionStorageService } from './sessionStorage';

const SESSION_KEY = 'farmagro_session';

const SESSION: AuthSession = {
  token: 'session-token',
  user: { id: 'PER002', role: 'VEND', firstNames: 'Luis', lastNames: 'Rojas', email: 'luis@farmagro.pe', status: true },
};

afterEach(() => localStorage.clear());

describe('sessionStorageService', () => {
  it('restores the saved session', () => {
    sessionStorageService.save(SESSION);

    expect(sessionStorageService.load()).toEqual(SESSION);
  });

  it('discards and clears an entry that is not valid JSON', () => {
    localStorage.setItem(SESSION_KEY, '{"user":');

    expect(sessionStorageService.load()).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards a stored session whose role or email is not valid', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...SESSION, user: { ...SESSION.user, role: 'OWNER' } }));
    expect(sessionStorageService.load()).toBeNull();

    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...SESSION, user: { ...SESSION.user, email: '' } }));
    expect(sessionStorageService.load()).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('forgets the session on clear', () => {
    sessionStorageService.save(SESSION);
    sessionStorageService.clear();

    expect(sessionStorageService.load()).toBeNull();
  });
});
