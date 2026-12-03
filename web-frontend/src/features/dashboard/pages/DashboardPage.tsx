import { Link } from 'react-router-dom';
import { ROLE_LABELS } from '../../../shared/constants/roles';
import { useDashboardData } from '../hooks/useDashboardData';
import styles from '../Dashboard.module.css';

/**
 * Dashboard screen. Presentational only: it renders the view model of useDashboardData, whose counter
 * values already reflect loading, error and data. Roles without counters get an empty state.
 */
export default function DashboardPage() {
  const { user, statCards, statsLoading, statsError, reloadStats, quickLinks } = useDashboardData();

  if (!user) return null;

  return (
    <div className={styles.page}>
      <div className={styles.banner}>
        <div>
          <h1 className={styles.welcome}>Hola, {user.firstNames} {user.lastNames}</h1>
          <p className={styles.role}>{ROLE_LABELS[user.role]} — Panel administrativo FarmAgro</p>
        </div>
        <span className={styles.bannerIcon} aria-hidden="true">🌱</span>
      </div>

      {statsError !== null && (
        <p className={styles.statsError} role="alert">
          No se pudieron cargar las estadísticas: {statsError}{' '}
          <button type="button" className={styles.retryButton} onClick={reloadStats}>Reintentar</button>
        </p>
      )}

      {statCards.length > 0 ? (
        <div className={styles.statsGrid} aria-busy={statsLoading}>
          {statCards.map((card) => (
            <div key={card.label} className={styles.statCard}>
              <div className={styles.statIcon} style={{ background: `${card.color}18`, color: card.color }} aria-hidden="true">
                {card.icon}
              </div>
              <div>
                <div className={styles.statValue}>{card.value}</div>
                <div className={styles.statLabel}>{card.label}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.statsEmpty} role="status">
          Tu rol no tiene indicadores en el panel. Usa los accesos rápidos para ir a tus módulos.
        </p>
      )}

      {quickLinks.length > 0 && (
        <>
          <h2 className={styles.sectionTitle}>Accesos rápidos</h2>
          <div className={styles.linksGrid}>
            {quickLinks.map((link) => (
              <Link key={link.path} to={link.path} className={styles.linkCard}>
                <span className={styles.linkIcon} aria-hidden="true">{link.icon}</span>
                <span className={styles.linkLabel}>{link.label}</span>
                <span className={styles.linkArrow} aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
