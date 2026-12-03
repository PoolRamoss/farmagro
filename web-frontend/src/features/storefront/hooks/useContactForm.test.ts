import { act, renderHook } from '@testing-library/react';
import type { FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { EMPTY_CONTACT } from '../utils/contact';
import { useContactForm } from './useContactForm';

function submitEvent() {
  return { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;
}

describe('useContactForm', () => {
  it('keeps an invalid request on screen with its errors and opens nothing', () => {
    const openLink = vi.fn();
    const { result } = renderHook(() => useContactForm(openLink));

    act(() => result.current.submit(submitEvent()));

    expect(openLink).not.toHaveBeenCalled();
    expect(result.current.sent).toBe(false);
    expect(result.current.errors.fullName).toBe('Ingresa tu nombre.');
  });

  it('opens the mail client with a valid request, clears the fields and allows another message', () => {
    const openLink = vi.fn();
    const { result } = renderHook(() => useContactForm(openLink));

    act(() => {
      result.current.update('fullName', 'Juan Pérez');
      result.current.update('phone', '988123456');
      result.current.update('message', 'Necesito una cotización mayorista.');
    });
    act(() => result.current.submit(submitEvent()));

    expect(openLink).toHaveBeenCalledTimes(1);
    expect(openLink.mock.calls[0][0]).toMatch(/^mailto:/);
    expect(result.current.sent).toBe(true);
    expect(result.current.values).toEqual(EMPTY_CONTACT);

    act(() => result.current.writeAnother());
    expect(result.current.sent).toBe(false);
  });

  it('avoids duplicate submits: a double click opens the mail client only once until another message is written', () => {
    const openLink = vi.fn();
    const { result } = renderHook(() => useContactForm(openLink));
    const fill = () => act(() => {
      result.current.update('fullName', 'Juan Pérez');
      result.current.update('phone', '988123456');
      result.current.update('message', 'Necesito una cotización mayorista.');
    });

    fill();
    const { submit } = result.current;
    act(() => {
      submit(submitEvent());
      submit(submitEvent());
    });
    expect(openLink).toHaveBeenCalledTimes(1);

    act(() => result.current.writeAnother());
    fill();
    act(() => result.current.submit(submitEvent()));
    expect(openLink).toHaveBeenCalledTimes(2);
  });

  it('clears the error of a field as soon as it is edited', () => {
    const { result } = renderHook(() => useContactForm(vi.fn()));

    act(() => result.current.submit(submitEvent()));
    act(() => result.current.update('fullName', 'Ana'));

    expect(result.current.errors.fullName).toBeUndefined();
    expect(result.current.errors.phone).toBeDefined();
  });
});
