import { useCallback, useMemo } from 'react';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { useGeographicLocations } from '../../locations/hooks/useGeographicLocations';
import { productService } from '../../products/services/productService';
import { supplierService } from '../../suppliers/services/supplierService';

interface CatalogNames {
  products: Map<string, string>;
  suppliers: Map<string, string>;
}

const EMPTY_NAMES: CatalogNames = { products: new Map(), suppliers: new Map() };

/**
 * The analytics API returns ids (PRD…, SUP…, ubigeo codes). This hook loads
 * the functional catalogs once to show readable names, falling back to the id.
 */
export function useCatalogNames() {
  const loadNames = useCallback(async (signal: AbortSignal): Promise<CatalogNames> => {
    const [products, suppliers] = await Promise.allSettled([productService.getAll(signal), supplierService.getAll(signal)]);
    return {
      products: new Map(products.status === 'fulfilled' ? products.value.map((p) => [p.id, p.name]) : []),
      suppliers: new Map(suppliers.status === 'fulfilled' ? suppliers.value.map((s) => [s.id, s.businessName]) : []),
    };
  }, []);
  const names = useAsyncResource(loadNames, EMPTY_NAMES);
  const { locations } = useGeographicLocations();

  const locationNames = useMemo(
    () => new Map(locations.map((location) => [String(location.ubigeoId), `${location.district} (${location.province})`])),
    [locations],
  );

  const productName = useCallback((id: string) => names.data.products.get(id) ?? id, [names.data.products]);
  const supplierName = useCallback((id: string) => names.data.suppliers.get(id) ?? id, [names.data.suppliers]);
  const locationName = useCallback((code: string) => locationNames.get(code) ?? `Ubigeo ${code}`, [locationNames]);

  return { productName, supplierName, locationName };
}
