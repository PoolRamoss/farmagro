import { useRecordMutations, type RecordMutations } from '@/hooks/use-record-mutations';
import { ProductService } from '@/services/product.service';
import type { Product, ProductRequest } from '@/types/product.types';

const describeProduct = (product: Product): string => `el producto "${product.name}"`;

/** Create, update, deactivate and restore products; `onChanged` reloads the screen data. */
export function useProductMutations(onChanged: () => void): RecordMutations<Product, ProductRequest> {
  return useRecordMutations<Product, ProductRequest>(ProductService, describeProduct, onChanged);
}
