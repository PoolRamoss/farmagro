/** Peruvian general sales tax (IGV). */
const IGV_RATE = 0.18;

/** Rounds to cents, avoiding binary floating-point drift (0.1 + 0.2). */
export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export interface SaleTotals {
  subtotal: number;
  discount: number;
  igv: number;
  total: number;
}

/** Catalog prices exclude IGV: tax applies to (subtotal - discount). */
export function calculateTotals(subtotal: number, discount: number): SaleTotals {
  const roundedSubtotal = roundMoney(subtotal);
  const roundedDiscount = roundMoney(discount);
  const taxableBase = Math.max(0, roundedSubtotal - roundedDiscount);
  const igv = roundMoney(taxableBase * IGV_RATE);
  return { subtotal: roundedSubtotal, discount: roundedDiscount, igv, total: roundMoney(taxableBase + igv) };
}
