import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { saleService } from '../services/saleService';
import type { Sale } from '../types/sale.types';
import { useSalesList } from './useSalesList';

vi.mock('../services/saleService', () => ({ saleService: { getAll: vi.fn(), getByStatus: vi.fn() } }));

const SALES = [
  { idSale: 1, invoiceNumber: 'B001-0001', mongoIdCustomer: 'PER006', status: 'PAID', salesChannel: 'Store', saleDate: '2026-11-30T10:00:00', total: 100, details: [] },
  { idSale: 2, invoiceNumber: 'F001-0002', mongoIdCustomer: 'PER007', status: 'PENDING', salesChannel: 'Web', saleDate: '2026-11-30T11:00:00', total: 50, details: [] },
] as unknown as Sale[];

/**
 * Rule: the search sends no unnecessary requests. Typing filters the rows already loaded, so no request is sent per
 * key; only the status filter reloads from the server, once per change, and it cancels the previous request.
 */
describe('the sales search sends no unnecessary requests', () => {
  it('typing in the search filters the loaded rows and sends no request per key', async () => {
    vi.mocked(saleService.getAll).mockResolvedValue(SALES);
    const { result } = renderHook(() => useSalesList());
    await waitFor(() => expect(result.current.sales.status).toBe('success'));

    for (const text of ['B', 'B0', 'B00', 'B001', 'B001-0001']) act(() => result.current.updateFilter('search', text));

    expect(saleService.getAll).toHaveBeenCalledTimes(1);
    expect(saleService.getByStatus).not.toHaveBeenCalled();
    expect(result.current.filteredSales.map((sale) => sale.invoiceNumber)).toEqual(['B001-0001']);
  });

  it('changing the status reloads once per change and cancels the request that was still running', async () => {
    vi.mocked(saleService.getAll).mockResolvedValue(SALES);
    vi.mocked(saleService.getByStatus).mockImplementation(() => new Promise<Sale[]>(() => undefined));
    const { result } = renderHook(() => useSalesList());
    await waitFor(() => expect(result.current.sales.status).toBe('success'));

    act(() => result.current.updateFilter('status', 'PAID'));
    act(() => result.current.updateFilter('status', 'PENDING'));

    const calls = vi.mocked(saleService.getByStatus).mock.calls;
    expect(calls.map(([status]) => status)).toEqual(['PAID', 'PENDING']);
    expect(calls[0][1]?.aborted).toBe(true);
    expect(calls[1][1]?.aborted).toBe(false);
  });
});
