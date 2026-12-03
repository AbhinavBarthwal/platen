import styles from './LampOverlay.module.css';

interface LampOverlayProps {
  active: boolean;
}

/**
 * Renders the warm cone of lamplight projecting upward from the carriage head
 * in Night mode. Driven by CSS custom property --lamp-x on the column container
 * so caret movement updates on the GPU without React re-renders.
 */
export function LampOverlay({ active }: LampOverlayProps) {
  return (
    <div
      data-testid="lamp-overlay"
      className={[styles.lampOverlay, active ? styles.active : '']
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      <div className={styles.darknessCone} />
      <div className={styles.amberBloom} />
    </div>
  );
}
