import { getCategoryLabel, PRODUCT_CATEGORIES } from '../../../shared/constants/productCategories';
import { formatCount } from '../../../shared/utils/format';
import ProductCard from '../components/ProductCard';
import { useCatalog } from '../hooks/useCatalog';
import styles from './CatalogPage.module.css';

/** Public catalog screen: renders the products and filters managed by useCatalog. */
export default function CatalogPage() {
  const {
    products, filteredProducts, search, setSearch, activeCategory, selectCategory, clearFilters, addToCart, addedProductId,
  } = useCatalog();

  const renderGrid = () => {
    if (products.status === 'loading') {
      return (
        <div className={styles.loadingState} role="status">
          <div className={styles.loadingSpinner} aria-hidden="true" />
          <span>Cargando catálogo...</span>
        </div>
      );
    }
    if (products.status === 'error') {
      return (
        <div className={styles.emptyState} role="alert">
          <p className={styles.emptyTitle}>No pudimos cargar el catálogo</p>
          <p className={styles.emptyDesc}>{products.error}</p>
          <button type="button" className={styles.emptyReset} onClick={products.reload}>Reintentar</button>
        </div>
      );
    }
    if (products.data.length === 0) {
      return (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>Catálogo en preparación</p>
          <p className={styles.emptyDesc}>Aún no hay productos disponibles. Vuelve pronto.</p>
        </div>
      );
    }
    if (filteredProducts.length === 0) {
      return (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>Sin resultados</p>
          <p className={styles.emptyDesc}>
            No encontramos productos para "{search || getCategoryLabel(activeCategory)}". Intenta con otro término.
          </p>
          <button type="button" className={styles.emptyReset} onClick={clearFilters}>Limpiar filtros y ver todo</button>
        </div>
      );
    }
    return (
      <div className={styles.grid}>
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} justAdded={addedProductId === product.id} onAdd={addToCart} />
        ))}
      </div>
    );
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderInner}>
          <span className={styles.pageEyebrow}>Catálogo completo</span>
          <h1 className={styles.pageTitle}>Productos para<br /><em>cada cultivo</em></h1>
          <p className={styles.pageSubtitle}>Productos certificados SENASA para el campo peruano.</p>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.toolbarInner}>
          <div className={styles.filterBar} role="group" aria-label="Filtrar por categoría">
            <button type="button" aria-pressed={activeCategory === ''}
              className={`${styles.filterPill} ${activeCategory === '' ? styles.filterPillActive : ''}`}
              onClick={() => selectCategory('')}>
              Todos
            </button>
            {PRODUCT_CATEGORIES.map((category) => (
              <button key={category.value} type="button" aria-pressed={activeCategory === category.value}
                className={`${styles.filterPill} ${activeCategory === category.value ? styles.filterPillActive : ''}`}
                onClick={() => selectCategory(category.value)}>
                {category.label}
              </button>
            ))}
          </div>

          <div className={styles.searchBox}>
            <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <input type="search" placeholder="Buscar productos, marcas..." aria-label="Buscar productos"
              value={search} onChange={(event) => setSearch(event.target.value)} className={styles.searchInput} />
            {search && (
              <button type="button" className={styles.searchClear} onClick={() => setSearch('')} aria-label="Borrar búsqueda">
                <span aria-hidden="true">✕</span>
              </button>
            )}
          </div>
        </div>

        <div className={styles.resultsCount}>
          <span className={styles.resultsCountInner} aria-live="polite">
            {products.status === 'loading' ? '...' : formatCount(filteredProducts.length, 'producto', 'productos')}
            {activeCategory && ` · ${getCategoryLabel(activeCategory)}`}
          </span>
        </div>
      </div>

      <div className={styles.gridSection}>
        <div className={styles.gridInner}>{renderGrid()}</div>
      </div>
    </div>
  );
}
