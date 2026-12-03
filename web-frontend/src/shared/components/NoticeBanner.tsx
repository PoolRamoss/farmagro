import type { NoticeMessage } from '../hooks/useNotice';
import styles from '../styles/AdminPage.module.css';

const TONE_CLASS = {
  success: styles.noticeSuccess,
  info: styles.noticeInfo,
  error: styles.noticeError,
} as const;

interface NoticeBannerProps {
  notice: NoticeMessage | null;
  onDismiss?: () => void;
}

/** Announces the result of an operation to sighted and screen-reader users. */
export default function NoticeBanner({ notice, onDismiss }: NoticeBannerProps) {
  if (!notice) return null;
  const isError = notice.tone === 'error';

  return (
    <div
      className={`${styles.notice} ${TONE_CLASS[notice.tone]}`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      <span>{notice.message}</span>
      {onDismiss && (
        <button type="button" className={styles.noticeDismiss} onClick={onDismiss} aria-label="Cerrar aviso">
          <span aria-hidden="true">✕</span>
        </button>
      )}
    </div>
  );
}
