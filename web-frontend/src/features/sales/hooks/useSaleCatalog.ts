import { useCallback } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { personService } from '../../persons/services/personService';
import type { Person } from '../../persons/types/person.types';
import { productService } from '../../products/services/productService';
import type { Product } from '../../products/types/product.types';
import { USER_ROLE } from '../../../shared/constants/roles';

interface SaleCatalog {
  customers: Person[];
  products: Product[];
}

const EMPTY_CATALOG: SaleCatalog = { customers: [], products: [] };

/** Loads the active customers and products offered in the point-of-sale dialog. */
export function useSaleCatalog() {
  const loadCatalog = useCallback(async (signal: AbortSignal): Promise<SaleCatalog> => {
    const [customers, products] = await Promise.all([
      personService.getByRole(USER_ROLE.customer, signal),
      productService.getActive(signal),
    ]);
    return { customers: customers.filter((customer) => customer.status), products };
  }, []);

  return useAsyncResource(loadCatalog, EMPTY_CATALOG);
}
