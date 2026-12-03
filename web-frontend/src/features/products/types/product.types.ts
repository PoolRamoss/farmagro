import type { UnknownRecord } from '../../../shared/api/responseGuards';

/** Batch embedded in a presentation (MongoDB `presentations[].batches[]`). */
export interface ProductBatch {
  _id?: string;
  batch_number?: string;
  batch_stock?: number;
  expiration_date?: string;
  status?: boolean;
}

/** Presentation embedded in a product (snake_case keys come from MongoDB). */
export interface ProductPresentation {
  _id?: string;
  label?: string;
  content?: number;
  unit_of_measure?: { name?: string; abbreviation?: string };
  sale_price?: number;
  current_stock?: number;
  barcode?: string;
  mongo_id_supplier?: string;
  status?: boolean;
  batches?: ProductBatch[];
}

export type ToxicityLevel = 'I' | 'II' | 'III' | 'IV';

/** Mirrors `ProductDTO`. */
export interface Product {
  id: string;
  name: string;
  brand: string;
  sanitaryRegistration?: string;
  description: string;
  activeIngredient?: string;
  toxicityLevel?: ToxicityLevel;
  requiresLicense?: boolean;
  categories: string[];
  imageUrl?: string;
  presentations: ProductPresentation[];
  /**
   * Presentations exactly as stored (all snake_case fields). Edits are applied on top of these
   * so fields the form does not show (shelf life, temperatures, dates...) are sent back intact.
   */
  presentationRecords?: readonly UnknownRecord[];
  price?: number;
  skuCode?: string;
  status: boolean;
}

/** Body sent to `POST /products` and `PUT /products/{id}`. */
export interface ProductRequest {
  name: string;
  brand: string;
  description: string;
  categories: string[];
  skuCode?: string;
  /** Empty string clears the registration; omitted keeps the stored value. */
  sanitaryRegistration?: string;
  price: number;
  presentations?: UnknownRecord[];
}

/** Identifiers and price needed to sell a product; the backend picks the batch by FEFO. */
export interface SellableUnit {
  productId: string;
  presentationId: string;
  unitPrice: number;
}
