import { CarriageTGlyph } from '../icons/PlatenIcons';
import styles from './CarriageHead.module.css';

interface CarriageHeadProps {
  offsetPercent?: number;
  isReturning?: boolean;
  jammed?: boolean;
  jamShaking?: boolean;
  strikeTick?: number;
}

export function CarriageHead({
  offsetPercent = 6,
  isReturning = false,
  jammed = false,
  jamShaking = false,
  strikeTick = 0,
}: CarriageHeadProps) {
  const strikerAnimClass =
    strikeTick > 0
      ? strikeTick % 2 === 0
        ? styles.strikerHitA
        : styles.strikerHitB
      : '';

  return (
    <div
      data-testid="carriage-head"
      className={[
        styles.head,
        isReturning ? styles.returning : '',
        jammed ? styles.jammed : '',
        jamShaking ? styles.jamShaking : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ left: `clamp(34px, ${offsetPercent}%, calc(100% - 34px))` }}
      aria-hidden="true"
    >
      {/* Upright miniature T typebar striker lunging up on every keystroke */}
      <span className={[styles.strikerArm, strikerAnimClass].filter(Boolean).join(' ')}>
        <CarriageTGlyph />
      </span>

      <span className={styles.dots}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </span>
    </div>
  );
}
