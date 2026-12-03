import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { toApiError } from './apiError';
import { expectArray, parseItem } from './responseGuards';

function httpError(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: '', headers: {}, config } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, response);
}

describe('toApiError', () => {
  it('distinguishes expired sessions from forbidden access', () => {
    expect(toApiError(httpError(401, {}))).toMatchObject({ kind: 'unauthorized', status: 401 });
    expect(toApiError(httpError(403, {}))).toMatchObject({
      kind: 'forbidden',
      message: 'No tienes permisos para realizar esta acción.',
    });
  });

  it('keeps useful validation messages but hides internal server details', () => {
    expect(toApiError(httpError(400, { message: 'Phone must have 9 numeric digits' })).message)
      .toBe('Phone must have 9 numeric digits');
    expect(toApiError(httpError(500, { message: 'NullPointerException at SaleServiceImpl' })).message)
      .toBe('El servidor no pudo completar la operación. Intenta nuevamente.');
  });

  it('reports network failures when there is no response', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK', { headers: new AxiosHeaders() });
    expect(toApiError(error)).toMatchObject({ kind: 'network' });
  });
});

describe('response guards', () => {
  it('rejects empty or unexpected successful responses', () => {
    expect(() => expectArray('', 'sales')).toThrow('La respuesta de ventas no tiene el formato esperado.');
    expect(() => parseItem(null, 'products', (value): value is object => value !== null))
      .toThrow('La respuesta de productos llegó vacía o incompleta.');
  });
});
