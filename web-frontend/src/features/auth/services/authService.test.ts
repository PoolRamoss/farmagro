import { describe, expect, it } from 'vitest';
import { toAuthSession } from './authService';

const LOGIN_RESPONSE = {
  id: 'PER006',
  role: 'CLIENT',
  documentType: 'RUC',
  documentNumber: '20123456789',
  firstNames: 'Ana',
  lastNames: 'Diaz',
  email: 'ana@mail.com',
  phone: '987654321',
  status: true,
  token: 'session-token',
  customer: { address: 'Av. Perfil 1', ubigeoId: 3 },
};

describe('toAuthSession', () => {
  it('turns a valid login response into the trusted session', () => {
    expect(toAuthSession(LOGIN_RESPONSE)).toEqual({
      token: 'session-token',
      user: {
        id: 'PER006',
        role: 'CLIENT',
        documentType: 'RUC',
        documentNumber: '20123456789',
        firstNames: 'Ana',
        lastNames: 'Diaz',
        email: 'ana@mail.com',
        phone: '987654321',
        status: true,
        customer: { address: 'Av. Perfil 1', ubigeoId: 3 },
      },
    });
  });

  it('leaves out a document type outside the contract and accepts a session without token', () => {
    const { token: _token, status: _status, customer: _customer, ...withoutOptionalFields } = LOGIN_RESPONSE;

    const session = toAuthSession({ ...withoutOptionalFields, documentType: 'PASSPORT' });

    expect(session.token).toBeNull();
    expect(session.user.documentType).toBeUndefined();
    expect(session.user.status).toBe(true);
    expect(session.user.customer).toBeUndefined();
  });

  it.each([
    ['an unknown role', { ...LOGIN_RESPONSE, role: 'OWNER' }],
    ['an empty id', { ...LOGIN_RESPONSE, id: '' }],
    ['an empty body', null],
    ['a list', [LOGIN_RESPONSE]],
  ])('rejects a response with %s instead of opening a session', (_case, response) => {
    expect(() => toAuthSession(response)).toThrow(expect.objectContaining({ name: 'ApiError', kind: 'invalid-response' }));
  });
});
