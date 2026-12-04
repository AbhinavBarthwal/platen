import styles from './Lamp.module.css';

interface LampProps {
  on: boolean;
  /** Beam apex — the foot of the typebar — in machine-column coordinates. */
  apexX: number;
  apexY: number;
  returning?: boolean;
  gliding?: boolean;
}

/**
 * Night lamp. One multiply layer over the paper: plum shade everywhere, with
 * a warm cone of light thrown upward from the typebar. Because it multiplies,
 * lit paper turns peach while the ink stays crisp and dark.
 */
export function Lamp({ on, apexX, apexY, returning = false, gliding = false }: LampProps) {
  // A desk lamp only throws so far: the beam fades out ~440px above the bulb.
  const h = Math.min(440, Math.max(120, apexY + 60));
  return (
    <div
      className={[styles.lamp, on ? styles.on : ''].join(' ')}
      data-testid="lamp-overlay"
      aria-hidden="true"
    >
      <div className={styles.shade} />
      <div
        className={[styles.beamPos, returning ? styles.returning : '', gliding ? styles.gliding : '']
          .filter(Boolean)
          .join(' ')}
        style={{ transform: `translate3d(${apexX}px, ${apexY}px, 0)` }}
      >
        <div className={styles.beam} style={{ width: h * 2.9, height: h }} />
        <div className={styles.halo} />
      </div>
    </div>
  );
}
