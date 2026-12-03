import type { ReactNode } from 'react';
import type { PaperColor } from '../../types/page';
import { LampOverlay } from './LampOverlay';
import styles from './PaperSheet.module.css';

interface PaperSheetProps {
  paperColor?: PaperColor;
  isEmpty?: boolean;
  jamShaking?: boolean;
  lampActive?: boolean;
  isTypingActive?: boolean;
  strikeTick?: number;
  feedTick?: number;
  children?: ReactNode;
}

export function PaperSheet({
  paperColor = 'cream',
  isEmpty = false,
  jamShaking = false,
  lampActive = false,
  isTypingActive = false,
  strikeTick = 0,
  feedTick = 0,
  children,
}: PaperSheetProps) {
  const feedClass =
    feedTick > 0
      ? feedTick % 2 === 0
        ? styles.feedRatchetEven
        : styles.feedRatchetOdd
      : '';

  const strikeClass =
    strikeTick > 0
      ? strikeTick % 2 === 0
        ? styles.strikeImpulseEven
        : styles.strikeImpulseOdd
      : '';

  return (
    <section
      data-testid="paper-sheet"
      data-typing-active={isTypingActive ? 'true' : 'false'}
      className={[
        styles.sheet,
        isTypingActive ? styles.typingRecoil : '',
        jamShaking ? styles.jamShaking : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-paper={paperColor}
      aria-label="Typewriter paper sheet"
    >
      {/* Stable inner wrappers swap alternating keyframe classes without remounting textarea */}
      <div className={[styles.physicsShell, feedClass].filter(Boolean).join(' ')}>
        <div className={[styles.strikeLayer, strikeClass].filter(Boolean).join(' ')}>
          <div className={styles.grainOverlay} aria-hidden="true" />
          <div className={styles.fiberOverlay} aria-hidden="true" />

          <div className={styles.content}>
            {children}

            {isEmpty && (
              <div className={styles.emptyState}>
                <p className={styles.emptyPrompt}>Need a first line?</p>
                <p className={styles.emptyStart}>Begin here.</p>
              </div>
            )}
          </div>

          <LampOverlay active={lampActive} />
          <div className={styles.bottomRollerShadow} aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
