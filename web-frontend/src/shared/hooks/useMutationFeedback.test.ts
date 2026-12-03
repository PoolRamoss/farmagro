import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useMutationFeedback } from './useMutationFeedback';

/**
 * Rule: the result of every important operation is communicated. `useMutationFeedback` shows a success notice and
 * refreshes the list only after the server confirms, or an error notice with the server's reason; every
 * `use*Actions` hook of the admin screens runs its writes through it.
 */
const ACTION_HOOKS = Object.entries(import.meta.glob<string>('/src/features/*/hooks/use*Actions.ts', { query: '?raw', import: 'default', eager: true }));

describe('the result of important operations is communicated on the page', () => {
  it('a successful operation shows its success notice and refreshes the list', async () => {
    const notify = vi.fn();
    const refresh = vi.fn();
    const { result } = renderHook(() => useMutationFeedback(notify, refresh));

    await result.current(async () => undefined, { success: () => 'Venta B001-0042 registrada correctamente.', failure: 'No se pudo registrar la venta.' });

    expect(notify).toHaveBeenCalledWith('Venta B001-0042 registrada correctamente.', 'success');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('a failed operation shows an error notice with the reason given by the server and does not refresh', async () => {
    const notify = vi.fn();
    const refresh = vi.fn();
    const { result } = renderHook(() => useMutationFeedback(notify, refresh));

    await result.current(async () => { throw new Error('Stock insuficiente.'); }, { success: 'Venta registrada.', failure: 'No se pudo registrar la venta.' });

    expect(notify).toHaveBeenCalledWith('No se pudo registrar la venta. Stock insuficiente.', 'error');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('can pass the error on, so the dialog stays open to retry', async () => {
    const { result } = renderHook(() => useMutationFeedback(vi.fn(), vi.fn()));
    await expect(result.current(async () => { throw new Error('Rechazado'); }, { success: 'OK', failure: 'Falló.' }, { rethrow: true }))
      .rejects.toThrow('Rechazado');
  });

  it('every use*Actions hook of the admin screens communicates its results through useMutationFeedback', () => {
    expect(ACTION_HOOKS.map(([path]) => path.split('/').pop()).sort()).toEqual([
      'useDeliveryActions.ts', 'usePersonActions.ts', 'useProductActions.ts', 'usePurchaseActions.ts', 'useSaleActions.ts', 'useSupplierActions.ts',
    ]);
    for (const [path, source] of ACTION_HOOKS) expect(source, path).toContain('useMutationFeedback(');
  });
});
