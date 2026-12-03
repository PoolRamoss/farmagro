export type MovementType = 'INBOUND' | 'OUTBOUND';

/** Stock movement derived from purchases (inbound) and sales (outbound). */
export interface InventoryMovement {
  id: string;
  type: MovementType;
  productId: string;
  productName: string;
  presentationId: string;
  batchId: string;
  quantity: number;
  unitCost: number;
  userId: string;
  reference: string;
  notes?: string;
  occurredAt?: string;
}
