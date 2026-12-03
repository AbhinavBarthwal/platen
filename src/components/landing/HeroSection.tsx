import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTypewriterPhysics } from '../../hooks/useTypewriterPhysics';
import { countChars } from '../../lib/cap';
import type { ThemeMode } from '../../types/page';
import { CarriageRod } from '../typewriter/CarriageRod';
import { PaperSheet } from '../typewriter/PaperSheet';
import { TypewriterEditor, type CaretPosition } from '../typewriter/TypewriterEditor';
import styles from './Landing.module.css';

const HERO_MAX_CHARS = 150;

interface HeroSectionProps {
  theme: ThemeMode;
}

export function HeroSection({ theme }: HeroSectionProps) {
  const [text, setText] = useState('');
  const [caretPos, setCaretPos] = useState<CaretPosition>({
    xPercent: 8,
    xPx: 0,
    yPx: 0,
    isReturn: false,
  });
  const [jamShaking, setJamShaking] = useState(false);
  const columnRef = useRef<HTMLDivElement | null>(null);
  const physics = useTypewriterPhysics();

  const charCount = countChars(text);
  const isFull = charCount >= HERO_MAX_CHARS;

  const handleCaretMove = useCallback((pos: CaretPosition) => {
    setCaretPos(pos);
    if (columnRef.current) {
      const clamped = Math.min(93, Math.max(7, pos.xPercent));
      columnRef.current.style.setProperty('--lamp-x', `${clamped.toFixed(2)}%`);
    }
  }, []);

  const triggerPhysics = physics.triggerPhysics;

  const handleJam = useCallback(() => {
    triggerPhysics('key');
    setJamShaking(false);
    requestAnimationFrame(() => setJamShaking(true));
    window.setTimeout(() => setJamShaking(false), 260);
  }, [triggerPhysics]);

  return (
    <section className={styles.heroSection} aria-labelledby="hero-heading">
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>Distraction-free typewriter notes</p>
        <h1 id="hero-heading" className={styles.heroHeadline}>
          Write like it matters.
        </h1>
        <p className={styles.heroSubhead}>
          One finite 3,000-character sheet, moving carriage head, warm night
          lamplight, and offline privacy.
        </p>

        <div className={styles.ctaRow}>
          <Link to="/write" className={styles.primaryCta}>
            Start writing
          </Link>
          <a href="#how-it-feels" className={styles.secondaryCta}>
            See how it works
          </a>
        </div>
      </div>

      <div className={styles.heroMachine}>
        <div className={styles.miniTopMeta}>
          <span className={styles.miniLabel}>Try typing right here</span>
          <span
            className={[
              styles.miniCounter,
              isFull ? styles.miniCounterFull : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-live="polite"
          >
            {charCount} / {HERO_MAX_CHARS}
          </span>
        </div>

        <div ref={columnRef} className={styles.miniColumn}>
          <PaperSheet
            paperColor="cream"
            jamShaking={jamShaking}
            lampActive={theme === 'night'}
            isTypingActive={physics.isTypingActive}
            strikeTick={physics.strikeTick}
            feedTick={physics.feedTick}
          >
            <TypewriterEditor
              text={text}
              fontSize="M"
              ribbonColor="black"
              strictMode={false}
              maxChars={HERO_MAX_CHARS}
              onChangeText={setText}
              onTypingActivity={physics.triggerPhysics}
              onJam={handleJam}
              onCaretMove={handleCaretMove}
            />
          </PaperSheet>
          <CarriageRod
            headOffsetPercent={caretPos.xPercent}
            isReturning={caretPos.isReturn}
            jammed={isFull}
            jamShaking={jamShaking}
            strikeTick={physics.strikeTick}
          />
        </div>

        {isFull && (
          <div className={styles.miniFullHint} role="status">
            <span>Demo sheet full (150).</span>
            <Link to="/write" className={styles.inlineLink}>
              Open full 3,000-char page →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
