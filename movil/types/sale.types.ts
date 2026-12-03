export type TransactionStatus = 'PAID' | 'PENDING' | 'CANCELLED';
export type VoucherType = 'RECEIPT' | 'INVOICE';
export type PaymentMethod = 'Cash' | 'Transfer' | 'Yape' | 'Plin';
export type SalesChannel = 'Store' | 'WhatsApp' | 'Web' | 'Phone' | 'Other';

export const TRANSACTION_STATUSES: readonly TransactionStatus[] = ['PENDING', 'PAID', 'CANCELLED'];
export const PAYMENT_METHODS: readonly PaymentMethod[] = ['Cash', 'Transfer', 'Yape', 'Plin'];
export const SALES_CHANNELS: readonly SalesChannel[] = ['Store', 'WhatsApp', 'Web', 'Phone', 'Other'];

export interface SaleDetail {
  id?: number;
  productId: string;
  presentationId: string;
  batchId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: number;
  saleDate?: string;
  invoiceNumber: string;
  voucherType?: VoucherType;
  paymentMethod?: PaymentMethod;
  salesChannel?: SalesChannel;
  subtotal: number;
  discount: number;
  igv: number;
  total: number;
  status: TransactionStatus;
  notes?: string;
  customerId: string;
  sellerId: string;
  details: SaleDetail[];
}

export interface SaleDetailRequest {
  mongoIdProduct: string;
  mongoIdPresentation: string;
  /** Omitted: the backend picks the first-expiring batch that still has stock (FEFO). */
  mongoIdBatch?: string;
  quantity: number;
  unitPrice: number;
  itemDiscount: number;
  subtotal: number;
}

/** Payload for POST /sales; field names follow the backend SaleDTO. */
export interface SaleRequest {
  saleDate: string;
  /** Omitted: the backend assigns the next number of the B001/F001 series. */
  invoiceNumber?: string;
  voucherType: VoucherType;
  paymentMethod: PaymentMethod;
  salesChannel: SalesChannel;
  subtotal: number;
  discount: number;
  igv: number;
  total: number;
  status: TransactionStatus;
  notes?: string;
  mongoIdCustomer: string;
  mongoIdUser: string;
  details: SaleDetailRequest[];
}
