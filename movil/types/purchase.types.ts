import type { TransactionStatus } from './sale.types';

export interface PurchaseDetail {
  id?: number;
  productId: string;
  presentationId: string;
  batchId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Purchase {
  id: number;
  purchaseDate?: string;
  invoiceNumber: string;
  expectedDeliveryDate?: string;
  subtotal: number;
  igv: number;
  total: number;
  status: TransactionStatus;
  notes?: string;
  supplierId: string;
  userId: string;
  details: PurchaseDetail[];
}

/** Payload for PUT /purchases/{id}; field names follow the backend PurchaseDTO. */
export interface PurchaseRequest {
  purchaseDate?: string;
  invoiceNumber: string;
  expectedDeliveryDate?: string;
  subtotal: number;
  igv: number;
  total: number;
  status: TransactionStatus;
  notes?: string;
  mongoIdSupplier: string;
  mongoIdUser: string;
  details: {
    mongoIdProduct: string;
    mongoIdPresentation: string;
    mongoIdBatch: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
}
