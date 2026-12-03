import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useSubmission } from './useSubmission';

describe('useSubmission', () => {
  it('saves a valid request and runs onSaved once the save succeeds', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const onSaved = vi.fn();
    const { result } = renderHook(() => useSubmission(save, onSaved));

    await act(() => result.current.submit({ id: 1 }));

    expect(save).toHaveBeenCalledWith({ id: 1 });
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(result.current.saveError).toBeNull();
  });

  it('does not send an invalid draft (null request)', async () => {
    const save = vi.fn();
    const { result } = renderHook(() => useSubmission(save, vi.fn()));

    await act(() => result.current.submit(null));

    expect(save).not.toHaveBeenCalled();
  });

  it('keeps the error and skips onSaved when the save fails', async () => {
    const save = vi.fn().mockRejectedValue(new Error('Stock insuficiente'));
    const onSaved = vi.fn();
    const { result } = renderHook(() => useSubmission(save, onSaved));

    await act(() => result.current.submit({ id: 1 }));

    expect(onSaved).not.toHaveBeenCalled();
    expect(result.current.saveError).toBe('Stock insuficiente');
    expect(result.current.isSaving).toBe(false);
  });
});
