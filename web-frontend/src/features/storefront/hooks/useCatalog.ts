import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getCategoryLabel, matchesCategory } from '../../../shared/constants/productCategories';
import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';
import { productService } from '../../products/services/productService';
import type { Product } from '../../products/types/product.types';
import { useCartStore } from '../store/cartStore';
import { useTransientValue } from './useTransientValue';

const ADDED_FEEDBACK_MS = 1500;
const CATEGORY_PARAM = 'category';
const EMPTY_PRODUCTS: Product[] = [];

function matchesSearch(product: Product, query: string): boolean {
  if (!query) return true;
  const categoryText = product.categories.map(getCategoryLabel).join(' ');
  return [product.name, product.brand, categoryText, product.categories.join(' ')]
    .some((value) => value.toLowerCase().includes(query));
}

/**
 * Store catalog state: active products, category kept in the URL (`?category=`),
 * text search and the temporary "added to cart" feedback.
 */
export function useCatalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [addedProductId, showAdded] = useTransientValue<string>(ADDED_FEEDBACK_MS);
  const addItem = useCartStore((state) => state.addItem);
  const activeCategory = searchParams.get(CATEGORY_PARAM) ?? '';

  const loadProducts = useCallback((signal: AbortSignal) => productService.getActive(signal), []);
  const products = useAsyncResource(loadProducts, EMPTY_PRODUCTS);

  const query = search.trim().toLowerCase();
  const filteredProducts = useMemo(
    () => products.data.filter((product) => matchesCategory(product.categories, activeCategory) && matchesSearch(product, query)),
    [products.data, activeCategory, query],
  );

  const selectCategory = useCallback((category: string) => {
    setSearchParams(category ? { [CATEGORY_PARAM]: category } : {}, { replace: true });
  }, [setSearchParams]);

  const clearFilters = () => {
    setSearch('');
    selectCategory('');
  };

  const addToCart = (product: Product) => {
    addItem(product);
    showAdded(product.id);
  };

  return {
    products,
    filteredProducts,
    search,
    setSearch,
    activeCategory,
    selectCategory,
    clearFilters,
    addToCart,
    addedProductId,
  };
}
