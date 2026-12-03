export const DELIVERY_STATUSES = ['PENDING', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

/** Named access to each delivery status, so consumers never repeat the raw strings. */
export const DELIVERY_STATUS = {
  pending: 'PENDING',
  onTheWay: 'ON_THE_WAY',
  delivered: 'DELIVERED',
  cancelled: 'CANCELLED',
} as const satisfies Record<string, DeliveryStatus>;

export const DELIVERY_TYPES = ['Delivery', 'Pickup', 'Courier'] as const;
export type DeliveryType = (typeof DELIVERY_TYPES)[number];

/** Named access to each delivery type, so consumers never repeat the raw strings. */
export const DELIVERY_TYPE = {
  homeDelivery: 'Delivery',
  pickup: 'Pickup',
  courier: 'Courier',
} as const satisfies Record<string, DeliveryType>;

export function isDeliveryStatus(value: unknown): value is DeliveryStatus {
  return typeof value === 'string' && (DELIVERY_STATUSES as readonly string[]).includes(value);
}

export function isDeliveryType(value: unknown): value is DeliveryType {
  return typeof value === 'string' && (DELIVERY_TYPES as readonly string[]).includes(value);
}

/** Mirrors `DeliveryDTO`. */
export interface Delivery {
  idDelivery: number;
  deliveryType: DeliveryType;
  reference: string;
  deliveryAddress?: string;
  ubigeoId?: number;
  scheduledDate?: string;
  actualDate?: string;
  status: DeliveryStatus;
  notes?: string;
  saleId?: number;
}

/** Body of `POST /deliveries` and `PUT /deliveries/{id}` (mirrors `DeliveryDTO`). */
export interface DeliveryRequest {
  deliveryType: DeliveryType;
  reference: string;
  deliveryAddress?: string;
  ubigeoId: number;
  scheduledDate: string;
  actualDate?: string;
  status: DeliveryStatus;
  notes?: string;
  saleId: number;
}
