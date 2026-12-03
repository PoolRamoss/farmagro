import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { saleService } from '../services/saleService';
import type { Sale, SaleRequest } from '../types/sale.types';
import { useSaleActions } from './useSaleActions';

vi.mock('../services/saleService', () => ({
  saleService: { create: vi.fn(), pay: vi.fn(), cancel: vi.fn(), restore: vi.fn() },
}));

const SALE = { idSale: 7, invoiceNumber: 'B001-1234' } as Sale;
const REQUEST = { paymentMethod: 'Cash' } as SaleRequest;

function setup(confirm = () => true) {
  const notify = vi.fn();
  const onChanged = vi.fn();
  const { result } = renderHook(() => useSaleActions({ notify, onChanged, confirm }));
  return { result, notify, onChanged };
}

describe('useSaleActions', () => {
  it('announces a successful payment and refreshes the list', async () => {
    vi.mocked(saleService.pay).mockResolvedValue(undefined);
    const { result, notify, onChanged } = setup();

    await act(() => result.current.pay(SALE));

    expect(saleService.pay).toHaveBeenCalledWith(7);
    expect(notify).toHaveBeenCalledWith('Venta B001-1234 marcada como pagada.', 'success');
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('shows the server error on the page and rethrows so the dialog keeps the draft', async () => {
    vi.mocked(saleService.create).mockRejectedValue(new ApiError('validation', 'Stock insuficiente', 400));
    const { result, notify, onChanged } = setup();

    await expect(act(() => result.current.create(REQUEST))).rejects.toThrow('Stock insuficiente');

    await vi.waitFor(() => expect(notify).toHaveBeenCalledWith('No se pudo registrar la venta. Stock insuficiente', 'error'));
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('announces the voucher number assigned by the backend', async () => {
    vi.mocked(saleService.create).mockResolvedValue({ ...SALE, invoiceNumber: 'B001-0531' });
    const { result, notify, onChanged } = setup();

    await act(() => result.current.create(REQUEST));

    expect(notify).toHaveBeenCalledWith('Venta B001-0531 registrada correctamente.', 'success');
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('does not cancel when the user dismisses the confirmation, and says so', async () => {
    const { result, notify, onChanged } = setup(() => false);

    await act(() => result.current.cancel(SALE));

    expect(saleService.cancel).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('Operación cancelada: la venta B001-1234 no se modificó.', 'info');
    expect(onChanged).not.toHaveBeenCalled();
  });
});
