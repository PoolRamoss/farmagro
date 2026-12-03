import { create } from 'zustand';

interface SalesFeedState {
  revision: number;
  invalidateSales: () => void;
}

export const useSalesFeedStore = create<SalesFeedState>((set) => ({
  revision: 0,
  invalidateSales: () => set((state) => ({ revision: state.revision + 1 })),
}));
