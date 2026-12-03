import { useEffect, useRef, useState } from 'react';
import { CarriageRod } from '../typewriter/CarriageRod';
import styles from './Landing.module.css';

const SAMPLE_LINES = [
  '10:42 PM — The desk lamp is the only light left on.',
  'Three thousand characters feels small until you sit down',
  'and realize how much clutter usually hides between lines.',
  'One carriage. One sheet. Begin where you are.',
];

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function ScrollStory() {
  const reducedMotion = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [nightProgress, setNightProgress] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const totalScrollable = Math.max(1, rect.height - window.innerHeight);
      const raw = -rect.top / totalScrollable;
      const clamped = Math.min(1, Math.max(0, raw));
      const eased = Math.min(1, Math.max(0, (clamped - 0.12) / 0.68));

      if (stageRef.current) {
        stageRef.current.style.setProperty('--story-night', eased.toFixed(3));
        const lampX = 24 + eased * 44;
        stageRef.current.style.setProperty('--story-lamp-x', `${lampX.toFixed(1)}%`);
      }
      setNightProgress(eased);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <section
        id="how-it-feels"
        className={styles.storyReducedSection}
        aria-labelledby="story-heading"
      >
        <div className={styles.sectionHeader}>
          <p className={styles.eyebrow}>How it feels</p>
          <h2 id="story-heading" className={styles.sectionTitle}>
            From daylight clarity to quiet lamplight.
          </h2>
          <p className={styles.sectionLead}>
            Reduced motion is enabled, showing Day and Night side by side.
          </p>
        </div>

        <div className={styles.reducedGrid}>
          <article className={[styles.storyCard, styles.storyCardDay].join(' ')}>
            <span className={styles.modeTag}>Day mode</span>
            <p className={styles.storyText}>{SAMPLE_LINES.join('\n')}</p>
            <CarriageRod headOffsetPercent={28} />
          </article>

          <article className={[styles.storyCard, styles.storyCardNight].join(' ')}>
            <span className={styles.modeTagNight}>Night mode &amp; lamp cone</span>
            <div className={styles.staticNightStage}>
              <p className={styles.storyTextNight}>{SAMPLE_LINES.join('\n')}</p>
              <div className={styles.staticLampCone} aria-hidden="true" />
            </div>
            <CarriageRod headOffsetPercent={66} />
          </article>
        </div>
      </section>
    );
  }

  const isNightPhase = nightProgress > 0.45;

  return (
    <section
      id="how-it-feels"
      ref={trackRef}
      className={styles.storyTrack}
      aria-labelledby="story-heading"
    >
      <div
        ref={stageRef}
        className={styles.storySticky}
        data-night-active={isNightPhase ? 'true' : 'false'}
      >
        <div className={styles.storyInner}>
          <div className={styles.sectionHeader}>
            <p className={styles.eyebrow}>How it feels</p>
            <h2 id="story-heading" className={styles.sectionTitle}>
              {isNightPhase
                ? 'At night, the room dims to a cone of light.'
                : 'Start in warm daylight. Scroll into evening.'}
            </h2>
            <p className={styles.sectionLead}>
              {isNightPhase
                ? 'Only your active line and the few above it stay lit as the carriage lamp tracks every keystroke.'
                : 'Each key lands with subtle mechanical texture while older lines feed upward.'}
            </p>
          </div>

          <div className={styles.storyDemoWrap}>
            <div className={styles.storyPaper}>
              <div className={styles.storyLines}>
                {SAMPLE_LINES.map((line, idx) => (
                  <p key={idx} className={styles.storyLine}>
                    {line}
                  </p>
                ))}
              </div>
              <div className={styles.storyLampLayer} aria-hidden="true" />
            </div>
            <CarriageRod headOffsetPercent={24 + nightProgress * 44} />
          </div>
        </div>
      </div>
    </section>
  );
}
