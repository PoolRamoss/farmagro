import { useId } from 'react';
import styles from './Pagination.module.css';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

type PageEntry = { type: 'page'; page: number } | { type: 'gap'; key: 'gap-start' | 'gap-end' };

const MAX_VISIBLE_PAGES = 5;

function getVisiblePages(currentPage: number, totalPages: number): PageEntry[] {
  if (totalPages <= MAX_VISIBLE_PAGES) {
    return Array.from({ length: totalPages }, (_, index) => ({ type: 'page', page: index + 1 }));
  }
  const entries: PageEntry[] = [{ type: 'page', page: 1 }];
  if (currentPage > 3) entries.push({ type: 'gap', key: 'gap-start' });
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let page = start; page <= end; page += 1) entries.push({ type: 'page', page });
  if (currentPage < totalPages - 2) entries.push({ type: 'gap', key: 'gap-end' });
  entries.push({ type: 'page', page: totalPages });
  return entries;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
}: PaginationProps) {
  const pageSizeId = useId();
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <nav className={styles.paginationContainer} aria-label="Paginación">
      <div className={styles.paginationInfo}>
        <span aria-live="polite">
          Mostrando <span className={styles.totalHighlight}>{startItem}</span> - <span className={styles.totalHighlight}>{endItem}</span> de <span className={styles.totalHighlight}>{totalItems}</span> registros
        </span>

        {onPageSizeChange && (
          <div className={styles.pageSizeSelector}>
            <label htmlFor={pageSizeId}>Mostrar:</label>
            <select
              id={pageSizeId}
              className={styles.selectInput}
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>{option} / pág.</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className={styles.paginationButtons}>
        <button type="button" className={styles.pageBtn} onClick={() => onPageChange(1)}
          disabled={currentPage === 1} aria-label="Primera página">
          <span aria-hidden="true">««</span>
        </button>
        <button type="button" className={styles.pageBtn} onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1} aria-label="Página anterior">
          <span aria-hidden="true">‹</span> Ant.
        </button>

        {getVisiblePages(currentPage, totalPages).map((entry) =>
          entry.type === 'page' ? (
            <button
              type="button"
              key={`page-${entry.page}`}
              className={`${styles.pageBtn} ${currentPage === entry.page ? styles.pageBtnActive : ''}`}
              onClick={() => onPageChange(entry.page)}
              aria-label={`Página ${entry.page}`}
              aria-current={currentPage === entry.page ? 'page' : undefined}
            >
              {entry.page}
            </button>
          ) : (
            <span key={entry.key} className={styles.ellipsis} aria-hidden="true">...</span>
          ),
        )}

        <button type="button" className={styles.pageBtn} onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages} aria-label="Página siguiente">
          Sig. <span aria-hidden="true">›</span>
        </button>
        <button type="button" className={styles.pageBtn} onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages} aria-label="Última página">
          <span aria-hidden="true">»»</span>
        </button>
      </div>
    </nav>
  );
}
