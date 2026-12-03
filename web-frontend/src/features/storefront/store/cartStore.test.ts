import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '../../auth/store/authStore';
import type { AuthUser } from '../../auth/types/auth.types';
import type { Product } from '../../products/types/product.types';
import { bindCartToSession, useCartStore } from './cartStore';

const PRODUCT = { id: 'PRD001', name: 'Glyphosate 480', presentations: [] } as unknown as Product;
const ANA: AuthUser = { id: 'PER006', firstNames: 'Ana', lastNames: 'Diaz', email: 'ana@mail.com', role: 'CLIENT', status: true };
const LUIS: AuthUser = { ...ANA, id: 'PER007', email: 'luis@mail.com' };

describe('the cart follows the session, so no data passes from one account to another', () => {
  let unbind: () => void;

  beforeEach(() => {
    useAuthStore.setState({ user: ANA });
    useCartStore.setState({ items: [{ product: PRODUCT, quantity: 2 }] });
    unbind = bindCartToSession();
  });

  afterEach(() => {
    unbind();
    useAuthStore.setState({ user: null, endReason: null });
    useCartStore.setState({ items: [] });
  });

  it('empties the cart when the customer logs out', () => {
    useAuthStore.getState().logout();
    expect(useCartStore.getState().items).toEqual([]);
  });

  it('empties the cart when the session expires', () => {
    useAuthStore.getState().expireSession();
    expect(useCartStore.getState().items).toEqual([]);
  });

  it('empties the cart when another account signs in', () => {
    useAuthStore.setState({ user: LUIS });
    expect(useCartStore.getState().items).toEqual([]);
  });

  it('keeps the cart while the same customer stays signed in', () => {
    useAuthStore.setState({ token: 'renewed-token' });
    expect(useCartStore.getState().items).toHaveLength(1);
  });
});
