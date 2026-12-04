import styles from './FeedBlur.module.css';

/**
 * Progressive blur under the carriage rod: the paper below the platen goes
 * gradually out of focus, as if it is still curling in from underneath.
 * Stacked backdrop-filter layers, each masked to a deeper band.
 */
export function FeedBlur({ top }: { top: number }) {
  return (
    <div className={styles.feed} style={{ top }} aria-hidden="true">
      <div className={styles.shadow} />
      <div className={`${styles.layer} ${styles.l1}`} />
      <div className={`${styles.layer} ${styles.l2}`} />
      <div className={`${styles.layer} ${styles.l3}`} />
      <div className={`${styles.layer} ${styles.l4}`} />
      <div className={`${styles.layer} ${styles.l5}`} />
    </div>
  );
}
