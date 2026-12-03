export type DeliveryStatus = 'PENDING' | 'ON_THE_WAY' | 'DELIVERED' | 'CANCELLED';
export type DeliveryType = 'Delivery' | 'Pickup' | 'Courier';

export interface Delivery {
  id: number;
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

/** Payload for PUT /deliveries/{id}; field names follow the backend DeliveryDTO. */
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
