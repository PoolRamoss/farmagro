import { useCallback } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { productService } from '../../products/services/productService';

const NO_NAMES = new Map<string, string>();

/**
 * Names of every product (deactivated ones included, so old orders still read well) by id.
 * `productName` returns undefined while loading or when the product no longer exists.
 */
export function useProductNames() {
  const loadNames = useCallback(
    async (signal: AbortSignal) => new Map((await productService.getAll(signal)).map((product) => [product.id, product.name])),
    [],
  );
  const names = useAsyncResource(loadNames, NO_NAMES);
  const productName = useCallback((id: string) => names.data.get(id), [names.data]);
  return { productName, isLoading: names.status === 'loading' };
}
