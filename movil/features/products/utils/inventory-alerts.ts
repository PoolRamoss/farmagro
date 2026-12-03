import { COLORS } from '@/constants/colors';
import type { Product } from '@/types/product.types';
import { daysUntil } from '@/utils/date';

/** Batches expiring within this window are reported to the warehouse. */
export const EXPIRY_ALERT_DAYS = 60;
const LOW_STOCK_THRESHOLD = 10;

const EXPIRY_CRITICAL_DAYS = 15;
const EXPIRY_WARNING_DAYS = 30;

export interface ExpiryAlert {
  key: string;
  productName: string;
  presentationLabel: string;
  batchNumber: string;
  stock: number;
  daysRemaining: number;
}

export interface LowStockAlert {
  key: string;
  productName: string;
  presentationLabel: string;
  stock: number;
}

export function getExpiryColor(daysRemaining: number | null): string {
  if (daysRemaining === null) return COLORS.textMuted;
  if (daysRemaining <= EXPIRY_CRITICAL_DAYS) return COLORS.error;
  if (daysRemaining <= EXPIRY_WARNING_DAYS) return COLORS.warning;
  if (daysRemaining <= EXPIRY_ALERT_DAYS) return COLORS.caution;
  return COLORS.success;
}

export function getStockColor(stock: number): string {
  if (stock === 0) return COLORS.error;
  return stock < LOW_STOCK_THRESHOLD ? COLORS.warning : COLORS.success;
}

/** Active batches of active products expiring within EXPIRY_ALERT_DAYS, soonest first. */
export function buildExpiryAlerts(products: Product[], now: Date): ExpiryAlert[] {
  return products
    .filter((product) => product.active)
    .flatMap((product) =>
      product.presentations.filter((presentation) => presentation.active).flatMap((presentation) =>
        presentation.batches
          .filter((batch) => batch.active && batch.stock > 0 && batch.expirationDate)
          .map((batch) => ({
            key: `${presentation.id}-${batch.id}`,
            productName: product.name,
            presentationLabel: presentation.label,
            batchNumber: batch.batchNumber,
            stock: batch.stock,
            daysRemaining: daysUntil(batch.expirationDate ?? '', now),
          })),
      ),
    )
    .filter((alert) => alert.daysRemaining <= EXPIRY_ALERT_DAYS)
    .sort((first, second) => first.daysRemaining - second.daysRemaining);
}

/** Active presentations of active products whose current stock is below LOW_STOCK_THRESHOLD. */
export function buildLowStockAlerts(products: Product[]): LowStockAlert[] {
  return products.filter((product) => product.active).flatMap((product) =>
    product.presentations
      .filter((presentation) => presentation.active && presentation.currentStock < LOW_STOCK_THRESHOLD)
      .map((presentation) => ({
        key: presentation.id,
        productName: product.name,
        presentationLabel: presentation.label,
        stock: presentation.currentStock,
      })),
  );
}
