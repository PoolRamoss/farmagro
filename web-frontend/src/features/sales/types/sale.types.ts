import type { TransactionStatus } from '../../../shared/constants/transactionStatus';
import type { DELIVERY_TYPE } from '../../deliveries/types/delivery.types';
import type { PaymentMethod, SalesChannel, VoucherType } from '../constants/saleOptions';

/** The code unions are derived from `constants/saleOptions.ts`, where each code is declared once. */
export type { PaymentMethod, SalesChannel, VoucherType };

/** Mirrors `SaleDetailDTO`. */
export interface SaleDetail {
  idSaleDetail?: number;
  quantity: number;
  unitPrice: number;
  itemDiscount: number;
  subtotal: number;
  saleId?: number;
  mongoIdProduct: string;
  mongoIdPresentation: string;
  mongoIdBatch: string;
}

/** Mirrors `SaleDTO`. */
export interface Sale {
  idSale: number;
  saleDate?: string;
  invoiceNumber: string;
  voucherType?: VoucherType;
  paymentMethod?: PaymentMethod;
  subtotal: number;
  discount: number;
  igv: number;
  total: number;
  status: TransactionStatus;
  notes?: string;
  salesChannel?: SalesChannel;
  mongoIdCustomer: string;
  mongoIdUser: string;
  details: SaleDetail[];
}

/** Body of `POST /sales` and `PUT /sales/{id}`. */
export interface SaleRequest {
  saleDate: string;
  /** Omitted on creation: the backend assigns the next number of the B001/F001 series. */
  invoiceNumber?: string;
  voucherType: VoucherType;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discount: number;
  igv: number;
  total: number;
  status: TransactionStatus;
  notes?: string;
  salesChannel: SalesChannel;
  mongoIdCustomer: string;
  mongoIdUser: string;
  details: SaleLineRequest[];
  /** Online orders: the delivery the backend creates with the sale, in the same transaction. */
  delivery?: SaleDeliveryRequest;
}

/** How a web order reaches the customer: home delivery or pickup at the store (codes from `DELIVERY_TYPE`). */
export type FulfillmentType = typeof DELIVERY_TYPE.homeDelivery | typeof DELIVERY_TYPE.pickup;

/** `SaleDeliveryDTO`: home delivery (address required) or store pickup. */
export interface SaleDeliveryRequest {
  deliveryType: FulfillmentType;
  deliveryAddress?: string;
  reference?: string;
  ubigeoId: number;
}

/** Sale line sent to the backend; without `mongoIdBatch` the backend picks the batch by FEFO. */
export type SaleLineRequest = Omit<SaleDetail, 'idSaleDetail' | 'saleId' | 'mongoIdBatch'> & { mongoIdBatch?: string };

/** Editable line of a sale being built; `lineId` keeps React identity stable. */
export interface SaleDraftLine extends SaleLineRequest {
  lineId: string;
  productName: string;
}
