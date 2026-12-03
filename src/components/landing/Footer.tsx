import { Link } from 'react-router-dom';
import styles from './Landing.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.finalCtaCard}>
        <h2 className={styles.finalCtaTitle}>One sheet is waiting.</h2>
        <p className={styles.finalCtaSub}>
          No sign-up, no clutter — just open a fresh page and begin.
        </p>
        <Link to="/write" className={styles.primaryCta}>
          Start writing
        </Link>
      </div>

      <div className={styles.footerMeta}>
        <p>
          <strong>Privacy:</strong> Notes live solely on your device in
          IndexedDB. Zero keystroke logging or remote text tracking.
        </p>
        <p>
          <strong>Credits:</strong> Typography set in Special Elite (Apache 2.0)
          &amp; Inter (SIL Open Font License 1.1). Sound effects synthesized
          procedurally via the Web Audio API (self-authored, CC0/MIT).
        </p>
        <p className={styles.todoNote}>
          Source repository link: TODO — add public repository URL upon open-source release.
        </p>
      </div>
    </footer>
  );
}
