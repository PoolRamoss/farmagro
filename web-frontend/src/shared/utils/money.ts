/** Peruvian general sales tax (IGV). */
export const IGV_RATE = 0.18;

/** Rounds a monetary amount to cents, avoiding binary floating-point drift. */
export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export interface MoneyTotals {
  subtotal: number;
  igv: number;
  total: number;
}

/** Applies IGV over a taxable subtotal. */
export function calculateTotals(subtotal: number): MoneyTotals {
  const roundedSubtotal = roundMoney(subtotal);
  const igv = roundMoney(roundedSubtotal * IGV_RATE);
  return { subtotal: roundedSubtotal, igv, total: roundMoney(roundedSubtotal + igv) };
}

export function sumBy<T>(items: readonly T[], selector: (item: T) => number): number {
  return roundMoney(items.reduce((accumulator, item) => accumulator + selector(item), 0));
}
