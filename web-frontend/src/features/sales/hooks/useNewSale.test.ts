import { act, renderHook, waitFor } from '@testing-library/react';
import type { FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { SaleRequest } from '../types/sale.types';
import { useNewSale } from './useNewSale';

const { buildRequest } = vi.hoisted(() => ({ buildRequest: vi.fn() }));

vi.mock('./useSaleCatalog', () => ({
  useSaleCatalog: () => ({ status: 'success', data: { customers: [], products: [] }, error: null, reload: () => undefined }),
}));
vi.mock('./useSaleDraft', () => ({ useSaleDraft: () => ({ buildRequest }) }));

const REQUEST = { mongoIdCustomer: 'PER006' } as SaleRequest;

function submitEvent() {
  return { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;
}

describe('useNewSale', () => {
  it('saves the built sale and closes the dialog once the backend accepts it', async () => {
    buildRequest.mockReturnValue(REQUEST);
    const onCreate = vi.fn().mockResolvedValue(undefined);
    const onSaved = vi.fn();
    const { result } = renderHook(() => useNewSale({ sellerId: 'PER002', onCreate, onSaved }));

    expect(result.current.isReady).toBe(true);
    act(() => result.current.handleSubmit(submitEvent()));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onCreate).toHaveBeenCalledWith(REQUEST);
  });

  it('keeps the dialog open with the error when the backend rejects the sale', async () => {
    buildRequest.mockReturnValue(REQUEST);
    const onCreate = vi.fn().mockRejectedValue(new Error('Stock insuficiente'));
    const onSaved = vi.fn();
    const { result } = renderHook(() => useNewSale({ sellerId: 'PER002', onCreate, onSaved }));

    act(() => result.current.handleSubmit(submitEvent()));

    await waitFor(() => expect(result.current.saveError).not.toBeNull());
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('does not submit a draft that fails validation', () => {
    buildRequest.mockReturnValue(null);
    const onCreate = vi.fn();
    const { result } = renderHook(() => useNewSale({ sellerId: 'PER002', onCreate, onSaved: vi.fn() }));

    act(() => result.current.handleSubmit(submitEvent()));

    expect(onCreate).not.toHaveBeenCalled();
  });
});
