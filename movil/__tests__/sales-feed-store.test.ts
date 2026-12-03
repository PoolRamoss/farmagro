import { useSalesFeedStore } from '@/store/sales-feed.store';

// useCreateSale bumps the revision after a sale is saved; useSellerSales reloads the list when it changes.
describe('sales feed store', () => {
  it('moves the revision forward once per created sale', () => {
    const start = useSalesFeedStore.getState().revision;

    useSalesFeedStore.getState().invalidateSales();
    useSalesFeedStore.getState().invalidateSales();

    expect(useSalesFeedStore.getState().revision).toBe(start + 2);
  });

  it('notifies the lists that read the revision only while they are subscribed', () => {
    const start = useSalesFeedStore.getState().revision;
    const seen: number[] = [];
    const unsubscribe = useSalesFeedStore.subscribe((state) => {
      seen.push(state.revision);
    });

    useSalesFeedStore.getState().invalidateSales();
    unsubscribe();
    useSalesFeedStore.getState().invalidateSales();

    expect(seen).toEqual([start + 1]);
  });
});
