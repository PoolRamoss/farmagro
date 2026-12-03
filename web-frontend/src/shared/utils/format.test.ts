import { describe, expect, it } from 'vitest';
import { formatResourceValue } from './format';

describe('formatResourceValue', () => {
  it('shows a loading mark while the resource loads', () => {
    expect(formatResourceValue('loading', 12)).toBe('...');
  });

  it('shows a dash when the resource failed to load', () => {
    expect(formatResourceValue('error', 12)).toBe('—');
  });

  it('shows the value once the resource arrives, zero included', () => {
    expect(formatResourceValue('success', 12)).toBe(12);
    expect(formatResourceValue('success', 0)).toBe(0);
    expect(formatResourceValue('success', 'S/ 1 250,00')).toBe('S/ 1 250,00');
  });
});
