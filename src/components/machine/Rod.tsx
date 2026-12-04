import { useEffect, useRef, useState } from 'react';
import styles from './Rod.module.css';

export interface RodProps {
  /** Rod centre line, px from the top of the positioned parent. */
  y: number;
  /** Striker / pill centre, px from the left edge of the machine column. */
  headX: number;
  /** Optional starting pose: the rod glides from here to {y, headX}. */
  from?: { y: number; x: number } | null;
  introDelayMs?: number;
  strikeTick?: number;
  returning?: boolean;
  typing?: boolean;
  speedy?: boolean;
  bellTick?: number;
  lampOn?: boolean;
  jamShaking?: boolean;
  hidden?: boolean;
  onHeadClick?: () => void;
  headLabel?: string;
}

/** Last pose any rod settled in, so the next screen can pick up from it. */
export const rodMemory: { y: number | null; x: number | null } = { y: null, x: null };

/**
 * The carriage rod with its sliding head: a white pill with three status
 * LEDs and an upright "T" typebar that kicks up on every keystroke.
 */
export function Rod({
  y,
  headX,
  from = null,
  introDelayMs = 0,
  strikeTick = 0,
  returning = false,
  typing = false,
  speedy = false,
  bellTick = 0,
  lampOn = false,
  jamShaking = false,
  hidden = false,
  onHeadClick,
  headLabel,
}: RodProps) {
  const [intro, setIntro] = useState<'from' | 'gliding' | 'done'>(
    from ? 'from' : 'done'
  );
  const [bellFlash, setBellFlash] = useState(false);
  const firstBell = useRef(bellTick);

  useEffect(() => {
    if (intro !== 'from') return;
    const t1 = window.setTimeout(() => setIntro('gliding'), Math.max(16, introDelayMs));
    return () => window.clearTimeout(t1);
  }, [intro, introDelayMs]);

  useEffect(() => {
    if (intro !== 'gliding') return;
    const t = window.setTimeout(() => setIntro('done'), 640);
    return () => window.clearTimeout(t);
  }, [intro]);

  useEffect(() => {
    if (hidden || intro === 'from') return;
    rodMemory.y = y;
    rodMemory.x = headX;
  }, [y, headX, hidden, intro]);

  useEffect(() => {
    if (bellTick === firstBell.current) return;
    setBellFlash(true);
    const t = window.setTimeout(() => setBellFlash(false), 420);
    return () => window.clearTimeout(t);
  }, [bellTick]);

  const shownY = intro === 'from' && from ? from.y : y;
  const shownX = intro === 'from' && from ? from.x : headX;

  const leds = (
    <span className={styles.leds}>
      <span className={[styles.led, styles.led1, typing ? styles.on : ''].join(' ')} />
      <span className={[styles.led, styles.led2, speedy ? styles.on : ''].join(' ')} />
      <span className={[styles.led, styles.led3, bellFlash ? styles.on : ''].join(' ')} />
    </span>
  );

  const strikeClass =
    strikeTick > 0 ? (strikeTick % 2 === 0 ? styles.hitA : styles.hitB) : '';


  return (
    <div
      className={[
        styles.rodLayer,
        intro === 'gliding' ? styles.gliding : '',
        hidden ? styles.hidden : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ transform: `translate3d(0, ${shownY}px, 0)` }}
      aria-hidden={onHeadClick ? undefined : true}
      data-testid="carriage-rod"
    >
      <div className={styles.machine}>
        <div className={styles.rod}>
          <span className={`${styles.cap} ${styles.capLeft}`} />
          <span className={styles.bar} />
          <span className={`${styles.cap} ${styles.capRight}`} />
        </div>

        <div
          className={[
            styles.headTrack,
            returning ? styles.returning : '',
            jamShaking ? styles.jam : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ transform: `translate3d(${shownX}px, 0, 0)` }}
        >
          <span className={styles.trail} aria-hidden="true" />
          <span className={[styles.striker, strikeClass].filter(Boolean).join(' ')}>
            <span className={styles.strikerCap} />
            <span className={styles.strikerStem} />
            <span className={styles.strikerBase} />
          </span>
          <span className={[styles.bulb, lampOn ? styles.bulbOn : ''].join(' ')} />
          {onHeadClick ? (
            <button
              type="button"
              className={styles.pill}
              data-testid="carriage-head"
              aria-label={headLabel}
              onClick={onHeadClick}
            >
              {leds}
            </button>
          ) : (
            <div className={styles.pill} data-testid="carriage-head">
              {leds}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
