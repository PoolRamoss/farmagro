import type { DeliveryStatus } from '@/types/delivery.types';
import type { Role } from '@/types/person.types';
import type { ToxicityLevel } from '@/types/product.types';
import type { TransactionStatus } from '@/types/sale.types';

export const COLORS = {
  primary: '#2D6A4F',
  primaryDark: '#1B4332',
  primaryLight: '#52B788',
  primarySoft: '#D8F3DC',
  accent: '#95D5B2',
  white: '#FFFFFF',
  black: '#000000',
  background: '#F8FAF9',
  surface: '#FFFFFF',
  surfaceMuted: '#F5F5F5',
  border: '#E0EDE6',
  textPrimary: '#1B2D24',
  textSecondary: '#5A7A6A',
  textMuted: '#8FA89B',
  error: '#D62828',
  errorSoft: '#FFF0F0',
  warning: '#F4A261',
  warningSoft: '#FFF3E0',
  caution: '#E9C46A',
  success: '#52B788',
  successSoft: '#F0FFF4',
  info: '#2166AC',
  inactive: '#B0C4BB',
  admin: '#D62828',
  seller: '#2166AC',
  warehouse: '#E76F51',
  courier: '#7B2D8B',
  customer: '#2D6A4F',
};

/** Appends an alpha channel to a 6-digit hex color, e.g. withAlpha(COLORS.error, '18'). */
export const withAlpha = (hexColor: string, alphaHex: string): string => `${hexColor}${alphaHex}`;

export const ROLE_COLORS: Record<Role, string> = {
  ADMIN: COLORS.admin,
  VEND: COLORS.seller,
  ALMAC: COLORS.warehouse,
  DELIV: COLORS.courier,
  CLIENT: COLORS.customer,
};

export const TRANSACTION_STATUS_COLORS: Record<TransactionStatus, string> = {
  PENDING: COLORS.warning,
  PAID: COLORS.success,
  CANCELLED: COLORS.error,
};

export const DELIVERY_STATUS_COLORS: Record<DeliveryStatus, string> = {
  PENDING: COLORS.warning,
  ON_THE_WAY: COLORS.info,
  DELIVERED: COLORS.success,
  CANCELLED: COLORS.error,
};

export const TOXICITY_COLORS: Record<ToxicityLevel, string> = {
  I: COLORS.error,
  II: COLORS.warning,
  III: COLORS.caution,
  IV: COLORS.success,
};
