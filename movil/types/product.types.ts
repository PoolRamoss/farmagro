export type ToxicityLevel = 'I' | 'II' | 'III' | 'IV';

export const TOXICITY_LEVELS: readonly ToxicityLevel[] = ['I', 'II', 'III', 'IV'];

export interface Batch {
  id: string;
  batchNumber: string;
  stock: number;
  expirationDate?: string;
  active: boolean;
}

export interface Presentation {
  id: string;
  label: string;
  unitAbbreviation?: string;
  salePrice: number;
  currentStock: number;
  active: boolean;
  batches: Batch[];
}

/** Raw Mongo sub-document; kept so a PUT does not drop fields the app never edits. */
export type PresentationRecord = Record<string, unknown>;

export interface Product {
  id: string;
  name: string;
  brand?: string;
  sanitaryRegistration?: string;
  description?: string;
  activeIngredient?: string;
  toxicityLevel?: ToxicityLevel;
  requiresLicense: boolean;
  categories: string[];
  imageUrl?: string;
  price?: number;
  active: boolean;
  presentations: Presentation[];
  presentationRecords: PresentationRecord[];
}

/** Payload for POST/PUT /products. */
export interface ProductRequest {
  name: string;
  brand: string;
  sanitaryRegistration?: string;
  description: string;
  activeIngredient?: string;
  toxicityLevel?: ToxicityLevel;
  requiresLicense: boolean;
  categories: string[];
  imageUrl?: string;
  /** Used on create; the backend generates a standard presentation from this price. */
  price?: number;
  presentations?: PresentationRecord[];
}

export interface ProductFormValues {
  name: string;
  brand: string;
  sanitaryRegistration: string;
  description: string;
  activeIngredient: string;
  toxicityLevel: ToxicityLevel;
  requiresLicense: boolean;
  categories: string[];
  imageUrl: string;
  price: string;
}

export type ProductStatusFilter = 'active' | 'inactive' | 'all';
