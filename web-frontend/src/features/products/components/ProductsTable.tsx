import StatusBadge from '../../../shared/components/StatusBadge';
import { getCategoryLabel } from '../../../shared/constants/productCategories';
import { ACTIVE_STATUS_APPEARANCE } from '../../../shared/constants/transactionStatus';
import { formatCurrency } from '../../../shared/utils/format';
import type { Product } from '../types/product.types';
import { getProductPrice } from '../utils/productPresentation';
import styles from '../../../shared/styles/AdminPage.module.css';

interface ProductsTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onToggleStatus: (product: Product) => void;
}

export default function ProductsTable({ products, onEdit, onToggleStatus }: ProductsTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Producto</th>
            <th scope="col">Marca</th>
            <th scope="col">Categoría</th>
            <th scope="col">Precio</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const price = getProductPrice(product);
            return (
              <tr key={product.id} className={product.status ? '' : styles.inactive}>
                <td>
                  <div className={styles.productCell}>
                    {product.imageUrl ? <img src={product.imageUrl} alt="" className={styles.thumb} loading="lazy" /> : <span className={styles.thumbEmpty} aria-hidden="true">📦</span>}
                    <div>
                      <div className={styles.name}>{product.name}</div>
                      {product.skuCode && <div className={`${styles.subtext} ${styles.mono}`}>{product.skuCode}</div>}
                    </div>
                  </div>
                </td>
                <td>{product.brand}</td>
                <td>
                  <span className={styles.tag} style={{ background: '#d8f3dc', color: '#1b4332', borderColor: '#95d5b2' }}>
                    {product.categories[0] ? getCategoryLabel(product.categories[0]) : '—'}
                  </span>
                </td>
                <td className={styles.amount}>{price === null ? 'Sin precio' : formatCurrency(price)}</td>
                <td>
                  <StatusBadge appearance={product.status ? ACTIVE_STATUS_APPEARANCE.active : ACTIVE_STATUS_APPEARANCE.inactive} />
                </td>
                <td>
                  <div className={styles.actions}>
                    <button type="button" className={styles.btnIcon} onClick={() => onEdit(product)}
                      aria-label={`Editar ${product.name}`} title="Editar">
                      <span aria-hidden="true">✏️</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.btnIcon} ${product.status ? styles.btnIconDanger : styles.btnIconRestore}`}
                      onClick={() => onToggleStatus(product)}
                      aria-label={`${product.status ? 'Desactivar' : 'Restaurar'} ${product.name}`}
                      title={product.status ? 'Desactivar' : 'Restaurar'}
                    >
                      <span aria-hidden="true">{product.status ? '🔴' : '🔁'}</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
