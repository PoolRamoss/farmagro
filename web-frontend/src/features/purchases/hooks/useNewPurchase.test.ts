import { act, renderHook, waitFor } from '@testing-library/react';
import type { FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { PurchaseRequest } from '../types/purchase.types';
import { useNewPurchase } from './useNewPurchase';

const { buildRequest } = vi.hoisted(() => ({ buildRequest: vi.fn() }));

vi.mock('./usePurchaseCatalog', () => ({
  usePurchaseCatalog: () => ({ status: 'success', data: { suppliers: [], products: [] }, error: null, reload: () => undefined }),
}));
vi.mock('./usePurchaseDraft', () => ({ usePurchaseDraft: () => ({ buildRequest }) }));

const REQUEST = { invoiceNumber: 'F001-000123' } as PurchaseRequest;

function submitEvent() {
  return { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;
}

describe('useNewPurchase', () => {
  it('saves the built purchase and closes the dialog once the backend accepts it', async () => {
    buildRequest.mockReturnValue(REQUEST);
    const onCreate = vi.fn().mockResolvedValue(undefined);
    const onSaved = vi.fn();
    const { result } = renderHook(() => useNewPurchase({ userId: 'PER003', onCreate, onSaved }));

    expect(result.current.isReady).toBe(true);
    act(() => result.current.handleSubmit(submitEvent()));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onCreate).toHaveBeenCalledWith(REQUEST);
  });

  it('keeps the dialog open with the error when the backend rejects the purchase', async () => {
    buildRequest.mockReturnValue(REQUEST);
    const onCreate = vi.fn().mockRejectedValue(new Error('Proveedor inactivo'));
    const onSaved = vi.fn();
    const { result } = renderHook(() => useNewPurchase({ userId: 'PER003', onCreate, onSaved }));

    act(() => result.current.handleSubmit(submitEvent()));

    await waitFor(() => expect(result.current.saveError).toBe('Proveedor inactivo'));
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('does not submit a draft that fails validation', () => {
    buildRequest.mockReturnValue(null);
    const onCreate = vi.fn();
    const { result } = renderHook(() => useNewPurchase({ userId: 'PER003', onCreate, onSaved: vi.fn() }));

    act(() => result.current.handleSubmit(submitEvent()));

    expect(onCreate).not.toHaveBeenCalled();
  });
});
