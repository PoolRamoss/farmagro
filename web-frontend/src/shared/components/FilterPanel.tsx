import { useId, useState, type ReactNode } from 'react';
import styles from './FilterPanel.module.css';

interface FilterPanelProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Accessible name of the search box. */
  searchLabel?: string;
  /** Number of active filters, shown as a badge. */
  activeCount?: number;
  onClear?: () => void;
  /** Extra filters (chip groups, selects, date ranges). */
  children?: ReactNode;
}

/**
 * Search box plus a collapsible filter area.
 *
 *   <FilterPanel search={q} onSearchChange={setQ} activeCount={n} onClear={clear}>
 *     <FilterGroup label="Estado">...</FilterGroup>
 *   </FilterPanel>
 */
export default function FilterPanel({
  search,
  onSearchChange,
  searchPlaceholder = 'Buscar...',
  searchLabel = 'Buscar',
  activeCount = 0,
  onClear,
  children,
}: FilterPanelProps) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  return (
    <div className={styles.panel}>
      <div className={styles.mainRow}>
        <div className={styles.searchBox}>
          <svg className={styles.searchIcon} width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="search"
            className={styles.searchInput}
            placeholder={searchPlaceholder}
            aria-label={searchLabel}
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className={styles.clearSearch}
              onClick={() => onSearchChange('')}
              aria-label="Borrar búsqueda"
            >
              <span aria-hidden="true">✕</span>
            </button>
          )}
        </div>

        {children && (
          <button
            type="button"
            className={`${styles.filterBtn} ${open ? styles.filterBtnOpen : ''}`}
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={bodyId}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="8" y1="12" x2="16" y2="12" />
              <line x1="11" y1="18" x2="13" y2="18" />
            </svg>
            Filtros
            {activeCount > 0 && (
              <span className={styles.badge} aria-label={`${activeCount} filtros activos`}>{activeCount}</span>
            )}
            <svg
              className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
              width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        )}

        {activeCount > 0 && onClear && (
          <button type="button" className={styles.clearAll} onClick={onClear}>
            Limpiar filtros
          </button>
        )}
      </div>

      {children && open && (
        <div id={bodyId} className={styles.filterBody}>
          {children}
        </div>
      )}
    </div>
  );
}

/** Group of filter chips (status, role, type...). */
export function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.filterGroup} role="group" aria-label={label}>
      <span className={styles.filterGroupLabel}>{label}</span>
      <div className={styles.chipRow}>{children}</div>
    </div>
  );
}

export function FilterChip({
  label,
  active,
  onClick,
  color,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  color?: string;
}) {
  return (
    <button
      type="button"
      className={`${styles.chip} ${active ? styles.chipActive : ''}`}
      onClick={onClick}
      aria-pressed={active}
      style={active && color ? { borderColor: color, color, background: `${color}18` } : undefined}
    >
      {label}
    </button>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
  placeholder = 'Todos',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className={styles.filterGroup}>
      <label htmlFor={id} className={styles.filterGroupLabel}>{label}</label>
      <select id={id} className={styles.filterSelect} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

export function FilterDateRange({
  label,
  from,
  to,
  onFromChange,
  onToChange,
}: {
  label: string;
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}) {
  return (
    <div className={styles.filterGroup} role="group" aria-label={label}>
      <span className={styles.filterGroupLabel}>{label}</span>
      <div className={styles.dateRow}>
        <input
          className={styles.dateInput}
          type="date"
          value={from}
          max={to || undefined}
          onChange={(event) => onFromChange(event.target.value)}
          aria-label={`${label}: desde`}
        />
        <span className={styles.dateSep} aria-hidden="true">—</span>
        <input
          className={styles.dateInput}
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => onToChange(event.target.value)}
          aria-label={`${label}: hasta`}
        />
      </div>
    </div>
  );
}
