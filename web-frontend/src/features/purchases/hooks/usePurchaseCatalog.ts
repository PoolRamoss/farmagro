import { useCallback } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { productService } from '../../products/services/productService';
import type { Product } from '../../products/types/product.types';
import { supplierService } from '../../suppliers/services/supplierService';
import type { Supplier } from '../../suppliers/types/supplier.types';

interface PurchaseCatalog {
  suppliers: Supplier[];
  products: Product[];
}

const EMPTY_CATALOG: PurchaseCatalog = { suppliers: [], products: [] };

/** Loads the active suppliers and products a purchase order can reference. */
export function usePurchaseCatalog() {
  const loadCatalog = useCallback(async (signal: AbortSignal): Promise<PurchaseCatalog> => {
    const [suppliers, products] = await Promise.all([
      supplierService.getByStatus(true, signal),
      productService.getActive(signal),
    ]);
    return { suppliers, products };
  }, []);

  return useAsyncResource(loadCatalog, EMPTY_CATALOG);
}
