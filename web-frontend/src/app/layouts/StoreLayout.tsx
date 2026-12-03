import { useRef, useState, type KeyboardEvent } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ROUTES } from '../../shared/constants/routes';
import styles from './StoreLayout.module.css';

/** Session state the store header needs; null when nobody is signed in. */
export interface StoreLayoutSession {
  isCustomer: boolean;
}

interface StoreLayoutProps {
  session: StoreLayoutSession | null;
  cartCount: number;
  onLogout: () => void;
}

const STORE_NAV_ID = 'store-navigation';

/**
 * Presentational shell of the public store. Session and cart data are
 * injected by the application layer, so this layout has no store imports.
 * Below 900px the section links fold behind a menu button, so they stay
 * reachable on narrow screens.
 */
export default function StoreLayout({ session, cartCount, onLogout }: StoreLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setMenuOpen(false);

  const closeMenuOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || !menuOpen) return;
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div className={styles.layout}>
      <div className={styles.announcement}>
        <div className={styles.announcementInner}>
          <span>🌱 Envíos a todo el Perú</span>
          <span className={styles.announcementDivider} aria-hidden="true">·</span>
          <span>Asesoría técnica agronómica gratuita</span>
          <span className={styles.announcementDivider} aria-hidden="true">·</span>
          <span>Productos certificados SENASA</span>
        </div>
      </div>

      <header className={styles.header} onKeyDown={closeMenuOnEscape}>
        <div className={styles.headerInner}>
          <Link to={ROUTES.home} className={styles.logo} aria-label="FARMAGRO, ir al inicio">
            <svg className={styles.logoMark} viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M16 3C16 3 6 10 6 19a10 10 0 0 0 20 0C26 10 16 3 16 3Z" fill="currentColor" opacity="0.15" />
              <path d="M16 3C16 3 6 10 6 19a10 10 0 0 0 20 0C26 10 16 3 16 3Z" stroke="currentColor" strokeWidth="1.5" fill="none" />
              <path d="M16 12v12M12 17c0 0 2-3 4-5 2 2 4 5 4 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <div className={styles.logoText}>
              <span className={styles.logoName}>FARMAGRO</span>
              <span className={styles.logoTagline}>Agroquímica del Perú</span>
            </div>
          </Link>

          <button
            ref={menuButtonRef}
            type="button"
            className={styles.menuButton}
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={menuOpen}
            aria-controls={STORE_NAV_ID}
          >
            <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
          </button>

          <nav id={STORE_NAV_ID} className={menuOpen ? `${styles.nav} ${styles.navOpen}` : styles.nav}
            aria-label="Navegación de la tienda">
            <Link to={ROUTES.home} className={styles.navLink} onClick={closeMenu}>Inicio</Link>
            <Link to={ROUTES.catalog} className={styles.navLink} onClick={closeMenu}>Catálogo</Link>
            <a href="/#nosotros" className={styles.navLink} onClick={closeMenu}>Nosotros</a>
            <a href="/#contacto" className={styles.navLink} onClick={closeMenu}>Contacto</a>
          </nav>

          <div className={styles.actions}>
            <Link to={ROUTES.checkout} className={styles.btnCart}
              aria-label={cartCount > 0 ? `Ver carrito, ${cartCount} productos` : 'Ver carrito'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              {cartCount > 0 && <span className={styles.cartBadge} aria-hidden="true">{cartCount}</span>}
            </Link>

            {session ? (
              <div className={styles.sessionGroup}>
                {session.isCustomer ? (
                  <Link to={ROUTES.account} className={styles.btnSession}>Mi cuenta</Link>
                ) : (
                  <Link to={ROUTES.dashboard} className={styles.btnSession}>Panel</Link>
                )}
                <button type="button" className={styles.btnLogout} onClick={onLogout}>Salir</button>
              </div>
            ) : (
              <div className={styles.authActions}>
                <Link to={ROUTES.login} className={styles.btnLogin}>Iniciar sesión</Link>
                <Link to={ROUTES.register} className={styles.btnRegister}>Registrarse</Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <span className={styles.footerLogo}>FARMAGRO</span>
            <p className={styles.footerTagline}>
              Soluciones agroquímicas para el campo peruano.<br />
              Tecnología al servicio de la tierra.
            </p>
          </div>

          <div className={styles.footerLinks}>
            <div className={styles.footerCol}>
              <span className={styles.footerColTitle}>Productos</span>
              <Link to={`${ROUTES.catalog}?category=Herbicides`} className={styles.footerLink}>Herbicidas</Link>
              <Link to={`${ROUTES.catalog}?category=Insecticides`} className={styles.footerLink}>Insecticidas</Link>
              <Link to={`${ROUTES.catalog}?category=Fertilizers`} className={styles.footerLink}>Fertilizantes</Link>
              <Link to={`${ROUTES.catalog}?category=Fungicides`} className={styles.footerLink}>Fungicidas</Link>
            </div>
            <div className={styles.footerCol}>
              <span className={styles.footerColTitle}>Empresa</span>
              <a href="/#nosotros" className={styles.footerLink}>Nosotros</a>
              <a href="/#contacto" className={styles.footerLink}>Contacto</a>
              <Link to={ROUTES.register} className={styles.footerLink}>Crear cuenta</Link>
              <Link to={ROUTES.login} className={styles.footerLink}>Acceso sistema</Link>
            </div>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <span>&copy; {new Date().getFullYear()} Farmagro S.A. · Todos los derechos reservados.</span>
          <span>Productos certificados SENASA · Perú</span>
        </div>
      </footer>
    </div>
  );
}
