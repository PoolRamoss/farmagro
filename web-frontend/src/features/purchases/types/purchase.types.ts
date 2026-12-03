import type { TransactionStatus } from '../../../shared/constants/transactionStatus';

/** Mirrors `PurchaseDetailDTO`. */
export interface PurchaseDetail {
  idPurchaseDetails?: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  mongoIdProduct: string;
  mongoIdPresentation: string;
  mongoIdBatch: string;
}

/** Mirrors `PurchaseDTO`. */
export interface Purchase {
  idPurchase: number;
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
  details: PurchaseDetail[];
}

/** Batch received with a purchase line; the backend creates it empty and assigns its LOT id. */
export interface NewBatchRequest {
  batchNumber: string;
  manufactureDate?: string;
  expirationDate: string;
}

/** Purchase line sent to the backend: an existing batch (`mongoIdBatch`) or a new one (`newBatch`). */
export type PurchaseLineRequest = Omit<PurchaseDetail, 'idPurchaseDetails' | 'mongoIdBatch'> & {
  mongoIdBatch?: string;
  newBatch?: NewBatchRequest;
};

/** Body of `POST /purchases` and `PUT /purchases/{id}`. */
export interface PurchaseRequest {
  purchaseDate: string;
  invoiceNumber: string;
  expectedDeliveryDate?: string;
  subtotal: number;
  igv: number;
  total: number;
  /** Omitted on creation (PENDING); `PAID` on update confirms the reception. */
  status?: TransactionStatus;
  notes?: string;
  mongoIdSupplier: string;
  mongoIdUser: string;
  details: PurchaseLineRequest[];
}

/** Editable purchase line; `lineId` keeps React identity stable. */
export interface PurchaseDraftLine extends PurchaseLineRequest {
  lineId: string;
  productName: string;
  /** Batch shown in the draft table: its number, marked when it is new. */
  batchLabel: string;
}
