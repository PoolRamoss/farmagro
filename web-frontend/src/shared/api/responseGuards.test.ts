import { describe, expect, it } from 'vitest';
import { ApiError } from './apiError';
import { expectNumber, expectOneOf, isOneOf, readOneOf } from './responseGuards';

const isColor = isOneOf(['RED', 'GREEN']);

function invalidResponse(run: () => unknown) {
  try {
    run();
  } catch (error) {
    return error instanceof ApiError && error.kind === 'invalid-response';
  }
  return false;
}

describe('response guards for required and closed-set fields', () => {
  it('reads required amounts sent as numbers or BigDecimal strings', () => {
    expect(expectNumber({ total: 118 }, 'total', 'sales')).toBe(118);
    expect(expectNumber({ total: '118.50' }, 'total', 'sales')).toBe(118.5);
  });

  it('rejects a missing or non-numeric required amount instead of reading zero', () => {
    expect(invalidResponse(() => expectNumber({}, 'total', 'sales'))).toBe(true);
    expect(invalidResponse(() => expectNumber({ total: 'n/a' }, 'total', 'sales'))).toBe(true);
  });

  it('accepts only the values of a closed set', () => {
    expect(isColor('RED')).toBe(true);
    expect(isColor('BLUE')).toBe(false);
    expect(isColor(1)).toBe(false);
    expect(expectOneOf({ color: 'GREEN' }, 'color', isColor, 'sales')).toBe('GREEN');
    expect(invalidResponse(() => expectOneOf({ color: 'BLUE' }, 'color', isColor, 'sales'))).toBe(true);
  });

  it('reads an optional closed-set value as undefined when it is absent or unknown', () => {
    expect(readOneOf({ color: 'RED' }, 'color', isColor)).toBe('RED');
    expect(readOneOf({ color: 'BLUE' }, 'color', isColor)).toBeUndefined();
    expect(readOneOf({}, 'color', isColor)).toBeUndefined();
  });
});
