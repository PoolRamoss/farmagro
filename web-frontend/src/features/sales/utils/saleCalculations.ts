import { DOCUMENT_TYPE } from '../../../shared/constants/documents';
import { calculateTotals, roundMoney, sumBy, type MoneyTotals } from '../../../shared/utils/money';
import { VOUCHER_TYPE } from '../constants/saleOptions';
import type { SaleDetail, VoucherType } from '../types/sale.types';

/** Line subtotal = quantity × unit price − line discount, rounded to cents. */
export function calculateLineSubtotal(quantity: number, unitPrice: number, itemDiscount: number): number {
  return roundMoney(quantity * unitPrice - itemDiscount);
}

export interface SaleTotals extends MoneyTotals {
  discount: number;
}

/**
 * Sale header amounts with the backend rule (SaleFinancialValidator): `subtotal` is the gross
 * Σ quantity × unit price, `discount` is Σ line discounts, IGV applies to (subtotal − discount)
 * and `total` = subtotal − discount + IGV.
 */
export function calculateSaleTotals(
  lines: ReadonlyArray<Pick<SaleDetail, 'quantity' | 'unitPrice' | 'itemDiscount'>>,
): SaleTotals {
  const subtotal = sumBy(lines, (line) => line.quantity * line.unitPrice);
  const discount = sumBy(lines, (line) => line.itemDiscount);
  const taxable = calculateTotals(subtotal - discount);
  return { subtotal, discount, igv: taxable.igv, total: taxable.total };
}

/** Companies (RUC) receive an invoice; individuals receive a receipt. */
export function resolveVoucherType(documentType: string | undefined): VoucherType {
  return documentType === DOCUMENT_TYPE.ruc ? VOUCHER_TYPE.invoice : VOUCHER_TYPE.receipt;
}
