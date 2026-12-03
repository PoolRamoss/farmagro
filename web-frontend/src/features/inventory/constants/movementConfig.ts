import type { MovementType } from '../types/inventory.types';

export const MOVEMENT_CONFIG: Record<MovementType, { label: string; background: string; color: string; sign: string }> = {
  INBOUND: { label: 'Entrada', background: '#dcfce7', color: '#16a34a', sign: '+' },
  OUTBOUND: { label: 'Salida', background: '#fee2e2', color: '#dc2626', sign: '-' },
};

export const MOVEMENT_TYPES = Object.keys(MOVEMENT_CONFIG) as MovementType[];
