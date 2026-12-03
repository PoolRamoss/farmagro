import type { ReactNode } from 'react';
import styles from '../Auth.module.css';

interface AuthLayoutProps {
  imageUrl: string;
  imageAlt: string;
  quote: ReactNode;
  caption: string;
  subtitle: string;
  wide?: boolean;
  children: ReactNode;
}

/** Split layout shared by the login and register screens. */
export default function AuthLayout({ imageUrl, imageAlt, quote, caption, subtitle, wide = false, children }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <div className={styles.pageImage}>
        <img src={imageUrl} alt={imageAlt} className={styles.pageImageBg} />
        <div className={styles.pageImageOverlay} />
        <div className={styles.pageImageContent}>
          <p className={styles.pageImageQuote}>{quote}</p>
          <span className={styles.pageImageAuthor}>{caption}</span>
        </div>
      </div>

      <main className={`${styles.panelRight} ${wide ? styles.panelScroll : ''}`}>
        <div className={`${styles.card} ${wide ? styles.cardWide : ''}`}>
          <div className={styles.logo}>
            <div className={styles.logoMark}>
              <span className={styles.logoIcon} aria-hidden="true">🌱</span>
              <span className={styles.logoName}>FARMAGRO</span>
            </div>
            <span className={styles.logoSub}>{subtitle}</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
