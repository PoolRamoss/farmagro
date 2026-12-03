import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ANALYTICS_ROUTES } from '../../../shared/constants/routes';
import DateRangeFilter from '../components/DateRangeFilter';
import { useAnalyticsRange } from '../hooks/useAnalyticsRange';
import styles from '../Analytics.module.css';

const TABS = [
  { path: ANALYTICS_ROUTES.overview, label: 'Resumen general' },
  { path: ANALYTICS_ROUTES.persons, label: 'Personas' },
  { path: ANALYTICS_ROUTES.suppliers, label: 'Proveedores' },
  { path: ANALYTICS_ROUTES.salesPurchases, label: 'Ventas y compras' },
  { path: ANALYTICS_ROUTES.products, label: 'Productos e inventario' },
  { path: ANALYTICS_ROUTES.deliveries, label: 'Entregas' },
] as const;

/** Business intelligence area of the admin panel, backed by the analytics API. */
export default function AnalyticsPage() {
  const { range, setRange } = useAnalyticsRange();
  const { search } = useLocation();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Inteligencia de negocio</p>
          <h1 className={styles.title}>Analytics <span className={styles.titleAccent}>— Business Intelligence</span></h1>
          <p className={styles.subtitle}>Indicadores y tendencias clave para la toma de decisiones.</p>
        </div>
        <DateRangeFilter range={range} onChange={setRange} />
      </header>

      <nav className={styles.tabs} aria-label="Secciones de analytics">
        {TABS.map((tab) => (
          <NavLink key={tab.path} to={{ pathname: tab.path, search }}
            className={({ isActive }) => `${styles.tab} ${isActive ? styles.tabActive : ''}`}>
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
