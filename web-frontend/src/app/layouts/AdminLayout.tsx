import { useState, type ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import styles from './AdminLayout.module.css';

const ICON_PROPS = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const NAV_ICONS = {
  analytics: (
    <svg {...ICON_PROPS}>
      <line x1="4" y1="20" x2="20" y2="20" /><rect x="6" y="11" width="3" height="7" rx="0.5" />
      <rect x="11" y="6" width="3" height="12" rx="0.5" /><rect x="16" y="13" width="3" height="5" rx="0.5" />
    </svg>
  ),
  dashboard: (
    <svg {...ICON_PROPS}>
      <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  persons: (
    <svg {...ICON_PROPS}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  products: (
    <svg {...ICON_PROPS}>
      <path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7z" /><circle cx="12" cy="9" r="2.5" />
    </svg>
  ),
  suppliers: (
    <svg {...ICON_PROPS}>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  sales: (
    <svg {...ICON_PROPS}>
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  ),
  purchases: (
    <svg {...ICON_PROPS}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  inventory: (
    <svg {...ICON_PROPS}>
      <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  ),
  deliveries: (
    <svg {...ICON_PROPS}>
      <rect x="1" y="3" width="15" height="13" rx="1" />
      <path d="M16 8h4l3 5v3h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  ),
  logout: (
    <svg {...ICON_PROPS}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
} satisfies Record<string, ReactNode>;

export type AdminNavIcon = Exclude<keyof typeof NAV_ICONS, 'logout'>;

export interface AdminNavItem {
  path: string;
  label: string;
  icon: AdminNavIcon;
  badge?: string;
}

/** Signed-in user data the layout needs to render, already formatted. */
export interface AdminLayoutUser {
  fullName: string;
  initials: string;
  roleLabel: string;
}

interface AdminLayoutProps {
  user: AdminLayoutUser;
  navItems: AdminNavItem[];
  onLogout: () => void;
}

/**
 * Presentational shell of the admin panel. It knows nothing about the session
 * store: the application layer passes the user, the allowed menu and logout.
 */
export default function AdminLayout({ user, navItems, onLogout }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className={styles.shell}>
      <aside id="admin-sidebar" className={`${styles.sidebar} ${sidebarOpen ? styles.open : styles.collapsed}`}>
        <div className={styles.brand}>
          <span className={styles.brandIcon} aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
              <path d="M16 3C16 3 6 10 6 19a10 10 0 0 0 20 0C26 10 16 3 16 3Z" fill="currentColor" opacity="0.2" />
              <path d="M16 3C16 3 6 10 6 19a10 10 0 0 0 20 0C26 10 16 3 16 3Z" stroke="currentColor" strokeWidth="1.5" fill="none" />
              <path d="M16 12v12M12 17c0 0 2-3 4-5 2 2 4 5 4 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          {sidebarOpen && <span className={styles.brandName}>FarmAgro</span>}
        </div>

        <nav className={styles.nav} aria-label="Menú principal">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
              aria-label={item.label}
              title={item.label}
            >
              <span className={styles.navIcon}>{NAV_ICONS[item.icon]}</span>
              {sidebarOpen && <span className={styles.navLabel}>{item.label}</span>}
              {sidebarOpen && item.badge && <span className={styles.navBadge}>{item.badge}</span>}
            </NavLink>
          ))}
        </nav>

        <div className={styles.userSection}>
          <div className={styles.avatar} aria-hidden="true">{user.initials}</div>
          {sidebarOpen && (
            <>
              <div className={styles.userInfo}>
                <span className={styles.userName}>{user.fullName}</span>
                <span className={styles.userRole}>{user.roleLabel}</span>
              </div>
              <button type="button" className={styles.logoutBtn} onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión">
                {NAV_ICONS.logout}
              </button>
            </>
          )}
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.toggleBtn}
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? 'Contraer menú lateral' : 'Expandir menú lateral'}
            aria-expanded={sidebarOpen}
            aria-controls="admin-sidebar"
          >
            <span aria-hidden="true">☰</span>
          </button>
          <span className={styles.topbarTitle}>Sistema de Gestión Agroquímica</span>
          {!sidebarOpen && (
            <button type="button" className={styles.logoutBtnTop} onClick={onLogout}>Salir</button>
          )}
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
