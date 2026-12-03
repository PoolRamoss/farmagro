import { describe, expect, it } from 'vitest';
import { ROUTES } from '../../../shared/constants/routes';
import { readLoginLocationState } from './authRedirects';

describe('readLoginLocationState', () => {
  it('reads the page the user asked for before signing in', () => {
    expect(readLoginLocationState({ from: ROUTES.sales })).toEqual({ from: ROUTES.sales });
  });

  it('ignores a missing state or a state that is not an object', () => {
    expect(readLoginLocationState(null)).toEqual({});
    expect(readLoginLocationState(undefined)).toEqual({});
    expect(readLoginLocationState(ROUTES.sales)).toEqual({});
    expect(readLoginLocationState([ROUTES.sales])).toEqual({});
  });

  it('ignores a redirect that is missing, empty or not a string', () => {
    expect(readLoginLocationState({}).from).toBeUndefined();
    expect(readLoginLocationState({ from: '' }).from).toBeUndefined();
    expect(readLoginLocationState({ from: 42 }).from).toBeUndefined();
    expect(readLoginLocationState({ from: { pathname: ROUTES.sales } }).from).toBeUndefined();
  });
});
