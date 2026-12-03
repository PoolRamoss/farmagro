import { getCategoryLabel } from '../../../shared/constants/productCategories';
import { formatCurrency, truncate } from '../../../shared/utils/format';
import type { Product } from '../../products/types/product.types';
import { getProductPrice } from '../../products/utils/productPresentation';
import styles from '../pages/CatalogPage.module.css';

const DESCRIPTION_PREVIEW_LENGTH = 90;

interface ProductCardProps {
  product: Product;
  justAdded: boolean;
  onAdd: (product: Product) => void;
}

export default function ProductCard({ product, justAdded, onAdd }: ProductCardProps) {
  const price = getProductPrice(product);
  const category = product.categories[0];

  return (
    <article className={styles.card}>
      <div className={styles.cardImage}>
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className={styles.cardImg} loading="lazy" />
        ) : (
          <div className={styles.cardImagePlaceholder} aria-hidden="true">📦</div>
        )}
        <span className={styles.cardBadge}>{category ? getCategoryLabel(category) : 'Agroquímico'}</span>
      </div>

      <div className={styles.cardBody}>
        <span className={styles.cardBrand}>{product.brand}</span>
        <h3 className={styles.cardName}>{product.name}</h3>
        <p className={styles.cardDesc}>{truncate(product.description, DESCRIPTION_PREVIEW_LENGTH)}</p>
      </div>

      <div className={styles.cardFooter}>
        <span className={styles.cardPrice}>{price === null ? 'Consultar precio' : formatCurrency(price)}</span>
        <button
          type="button"
          className={`${styles.btnAdd} ${justAdded ? styles.btnAdded : ''}`}
          onClick={() => onAdd(product)}
          disabled={justAdded || price === null}
          aria-label={`Agregar ${product.name} al carrito`}
        >
          {justAdded ? '✓ Agregado' : '+ Agregar'}
        </button>
      </div>
    </article>
  );
}
