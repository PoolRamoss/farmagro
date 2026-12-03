import type { ChangeEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { onValidOption } from './formEvents';

type Color = 'red' | 'green';
const isColor = (value: unknown): value is Color => value === 'red' || value === 'green';

function selectEvent(value: string) {
  return { target: { value } } as ChangeEvent<HTMLSelectElement>;
}

describe('onValidOption types the value of a select with its guard instead of a cast', () => {
  it('passes a valid code to the typed state', () => {
    const apply = vi.fn<(value: Color) => void>();
    onValidOption(isColor, apply)(selectEvent('green'));
    expect(apply).toHaveBeenCalledWith('green');
  });

  it('ignores a value outside the list, so it never reaches the state', () => {
    const apply = vi.fn<(value: Color) => void>();
    onValidOption(isColor, apply)(selectEvent('purple'));
    expect(apply).not.toHaveBeenCalled();
  });
});
