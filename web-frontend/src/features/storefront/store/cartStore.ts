import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { roundMoney } from '../../../shared/utils/money';
import { useAuthStore } from '../../auth/store/authStore';
import type { Product } from '../../products/types/product.types';
import { getProductPrice } from '../../products/utils/productPresentation';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  replaceItems: (items: CartItem[]) => void;
}

const CART_STORAGE_KEY = 'farmagro-cart';

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity = 1) => {
        set((state) => {
          const existing = state.items.find((item) => item.product.id === product.id);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.product.id === product.id ? { product, quantity: item.quantity + quantity } : item,
              ),
            };
          }
          return { items: [...state.items, { product, quantity }] };
        });
      },

      removeItem: (productId) => {
        set((state) => ({ items: state.items.filter((item) => item.product.id !== productId) }));
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set((state) => ({
          items: state.items.map((item) => (item.product.id === productId ? { ...item, quantity } : item)),
        }));
      },

      clearCart: () => set({ items: [] }),

      replaceItems: (items) => set({ items }),
    }),
    { name: CART_STORAGE_KEY, version: 1 },
  ),
);

export function getCartSubtotal(items: readonly CartItem[]): number {
  return roundMoney(items.reduce((total, item) => total + (getProductPrice(item.product) ?? 0) * item.quantity, 0));
}

export function getCartItemCount(items: readonly CartItem[]): number {
  return items.reduce((count, item) => count + item.quantity, 0);
}

/**
 * Clears the cart whenever a signed-in user leaves (logout or expired session)
 * or a different account signs in, so no data leaks between sessions.
 * Returns the unsubscribe function.
 */
export function bindCartToSession(): () => void {
  return useAuthStore.subscribe((state, previous) => {
    const previousUserId = previous.user?.id;
    if (previousUserId && state.user?.id !== previousUserId) {
      useCartStore.getState().clearCart();
    }
  });
}
