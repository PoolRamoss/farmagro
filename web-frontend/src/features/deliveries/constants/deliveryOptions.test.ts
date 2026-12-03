import { describe, expect, it } from 'vitest';
import { canCancelDelivery, NEXT_DELIVERY_STATUS } from './deliveryOptions';

describe('delivery progression', () => {
  it('moves a delivery forward one step at a time', () => {
    expect(NEXT_DELIVERY_STATUS.PENDING).toBe('ON_THE_WAY');
    expect(NEXT_DELIVERY_STATUS.ON_THE_WAY).toBe('DELIVERED');
    expect(NEXT_DELIVERY_STATUS.DELIVERED).toBeUndefined();
  });

  it('lets only open deliveries be cancelled', () => {
    expect(canCancelDelivery('PENDING')).toBe(true);
    expect(canCancelDelivery('ON_THE_WAY')).toBe(true);
    expect(canCancelDelivery('DELIVERED')).toBe(false);
    expect(canCancelDelivery('CANCELLED')).toBe(false);
  });
});
