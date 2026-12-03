import { CarriageHead } from './CarriageHead';
import styles from './CarriageRod.module.css';

interface CarriageRodProps {
  headOffsetPercent?: number;
  isReturning?: boolean;
  jammed?: boolean;
  jamShaking?: boolean;
  strikeTick?: number;
}

export function CarriageRod({
  headOffsetPercent = 8,
  isReturning = false,
  jammed = false,
  jamShaking = false,
  strikeTick = 0,
}: CarriageRodProps) {
  return (
    <div className={styles.rodAssembly} aria-hidden="true">
      <span className={styles.endCapLeft} />
      <div className={styles.rodBar}>
        <div className={styles.rodHighlight} />
        <CarriageHead
          offsetPercent={headOffsetPercent}
          isReturning={isReturning}
          jammed={jammed}
          jamShaking={jamShaking}
          strikeTick={strikeTick}
        />
      </div>
      <span className={styles.endCapRight} />
    </div>
  );
}
