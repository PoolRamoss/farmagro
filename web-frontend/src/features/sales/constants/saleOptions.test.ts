import { describe, expect, it } from 'vitest';
import { PAYMENT_METHOD, PAYMENT_METHODS, SALES_CHANNEL, SALES_CHANNELS, VOUCHER_LABELS, VOUCHER_TYPE } from './saleOptions';

const sorted = (values: readonly string[]) => [...values].sort();

describe('sale codes declared once in constants/saleOptions.ts', () => {
  it('offers every sales channel code, and only those, with a label', () => {
    expect(sorted(SALES_CHANNELS.map((option) => option.value))).toEqual(sorted(Object.values(SALES_CHANNEL)));
  });

  it('offers every payment method code, and only those, with a label', () => {
    expect(sorted(PAYMENT_METHODS.map((option) => option.value))).toEqual(sorted(Object.values(PAYMENT_METHOD)));
  });

  it('labels every voucher type code', () => {
    expect(sorted(Object.keys(VOUCHER_LABELS))).toEqual(sorted(Object.values(VOUCHER_TYPE)));
  });
});
