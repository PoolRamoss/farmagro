import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { saleService } from '../../sales/services/saleService';
import type { Sale } from '../../sales/types/sale.types';
import { useCustomerOrders } from './useCustomerOrders';

vi.mock('../../sales/services/saleService', () => ({
  saleService: { cancel: vi.fn(), getByCustomer: vi.fn() },
}));

const ENTRY = { order: { idSale: 9, invoiceNumber: 'B001-0009' } as Sale, delivery: null };

describe('useCustomerOrders', () => {
  it('says the order was kept when the customer dismisses the cancellation', async () => {
    const { result } = renderHook(() => useCustomerOrders(undefined, () => false));
    await waitFor(() => expect(result.current.orders.status).toBe('success'));

    await act(() => result.current.cancelOrder(ENTRY));

    expect(saleService.cancel).not.toHaveBeenCalled();
    expect(result.current.cancelNotice).toBe('Operación cancelada: el pedido B001-0009 no se modificó.');
  });

  it('confirms a cancelled order on the page', async () => {
    vi.mocked(saleService.cancel).mockResolvedValue(undefined);
    const { result } = renderHook(() => useCustomerOrders(undefined, () => true));
    await waitFor(() => expect(result.current.orders.status).toBe('success'));

    await act(() => result.current.cancelOrder(ENTRY));

    expect(saleService.cancel).toHaveBeenCalledWith(9);
    expect(result.current.cancelNotice).toBe('Pedido B001-0009 cancelado. Su entrega también quedó anulada.');
  });
});
