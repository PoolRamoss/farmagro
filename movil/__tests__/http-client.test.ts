import { AxiosError, CanceledError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { ApiError } from '@/services/api-error';
import { httpClient, toApiError } from '@/services/http-client';
import { SaleService } from '@/services/sale.service';
import type { SaleRequest } from '@/types/sale.types';
import { parseItem } from '@/utils/response-guards';

const config = { headers: {} } as InternalAxiosRequestConfig;

function httpError(status: number, data: unknown = {}): AxiosError {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, {
    status,
    statusText: '',
    data,
    headers: {},
    config,
  });
}

describe('toApiError', () => {
  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [500, 'server'],
  ])('maps HTTP %i to %s', (status, kind) => {
    expect(toApiError(httpError(status)).kind).toBe(kind);
  });

  it('shows the backend message for validation errors', () => {
    const error = toApiError(httpError(400, { message: 'Phone must have 9 numeric digits' }));
    expect(error).toMatchObject({ kind: 'validation', message: 'Phone must have 9 numeric digits', status: 400 });
  });

  it('never leaks raw server text for unexpected failures', () => {
    const error = toApiError(httpError(500, { message: 'NullPointerException at line 42' }));
    expect(error.message).not.toContain('NullPointerException');
  });

  it('distinguishes network, timeout and cancelled requests', () => {
    expect(toApiError(new AxiosError('Network Error', 'ERR_NETWORK', config)).kind).toBe('network');
    expect(toApiError(new AxiosError('timeout', 'ECONNABORTED', config)).kind).toBe('timeout');
    expect(toApiError(new CanceledError()).kind).toBe('cancelled');
  });
});

describe('empty and malformed answers', () => {
  const toNamed = (record: Record<string, unknown>) => (typeof record.id === 'string' ? { id: record.id } : null);
  const noContent = { data: '', status: 204 } as AxiosResponse;
  const SALE: SaleRequest = {
    saleDate: '2026-11-29T10:00:00', voucherType: 'RECEIPT', paymentMethod: 'Cash', salesChannel: 'Store',
    subtotal: 100, discount: 0, igv: 18, total: 118, status: 'PENDING', mongoIdCustomer: 'PER006', mongoIdUser: 'PER002',
    details: [],
  };

  function caught(run: () => unknown): unknown {
    try {
      run();
    } catch (error) {
      return error;
    }
    return undefined;
  }

  it.each([[''], [null], [undefined]])('reports an empty body (%p) where an entity was expected', (body) => {
    const error = caught(() => parseItem(body, 'ventas', toNamed));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'invalid-response', message: 'El servidor no devolvió los datos de ventas.' });
  });

  it('tells a malformed body and a record without the required fields apart from an empty one', () => {
    expect(caught(() => parseItem('<html>', 'ventas', toNamed))).toMatchObject({
      message: 'La respuesta de ventas no tiene el formato esperado.',
    });
    expect(caught(() => parseItem({ total: 10 }, 'ventas', toNamed))).toMatchObject({
      message: 'La respuesta de ventas no tiene los campos requeridos.',
    });
  });

  it('fails a sale creation answered with 204 and accepts it for operations without a body', async () => {
    jest.spyOn(httpClient, 'post').mockResolvedValueOnce(noContent);
    jest.spyOn(httpClient, 'patch').mockResolvedValueOnce(noContent);

    await expect(SaleService.create(SALE)).rejects.toMatchObject({
      kind: 'invalid-response',
      message: 'El servidor no devolvió los datos de ventas.',
    });
    await expect(SaleService.pay(7)).resolves.toBeUndefined();
  });
});
