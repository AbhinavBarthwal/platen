import {
  ExportShareIcon,
  FindIcon,
  PagesIcon,
  SoundIcon,
  StyleIcon,
  ThemeIcon,
} from '../icons/PlatenIcons';
import styles from './Landing.module.css';

const FEATURES = [
  {
    title: '3,000-character constraint',
    body: 'Every sheet ends at 3,000 characters. Enough space for one clear thought without spiraling into endless folders.',
    icon: <StyleIcon />,
  },
  {
    title: 'Procedural sound',
    body: 'Mechanical key strikes, spacebar thud, paper-feed ratchet, and carriage return bell synthesized locally. Off until you opt in.',
    icon: <SoundIcon muted={false} />,
  },
  {
    title: 'Moving night lamp',
    body: 'Dim the interface to near-black plum. A soft amber beam follows your carriage head across the active line.',
    icon: <ThemeIcon theme="day" />,
  },
  {
    title: 'Multi-page & search',
    body: 'Autosaved locally every 500ms. Manage multiple pages, search across everything, or toggle Strict strike-through mode.',
    icon: <PagesIcon />,
  },
  {
    title: '1080×1350 PNG & .txt',
    body: 'Render any sheet into a textured 1080×1350 card image to share or download, or grab clean plain text anytime.',
    icon: <ExportShareIcon />,
  },
  {
    title: 'Works offline (PWA)',
    body: 'Install Platen to your home screen or desktop. Write on planes and trains with zero accounts and zero network calls.',
    icon: <FindIcon />,
  },
];

export function FeaturesGrid() {
  return (
    <section
      id="features"
      className={styles.sectionBlock}
      aria-labelledby="features-heading"
    >
      <div className={styles.sectionHeader}>
        <p className={styles.eyebrow}>Features</p>
        <h2 id="features-heading" className={styles.sectionTitle}>
          Built for quiet ritual, not formatting toolbars.
        </h2>
      </div>

      <div className={styles.featuresGrid}>
        {FEATURES.map((feat) => (
          <article key={feat.title} className={styles.featureCard}>
            <span className={styles.featureIcon} aria-hidden="true">
              {feat.icon}
            </span>
            <h3 className={styles.featureTitle}>{feat.title}</h3>
            <p className={styles.featureBody}>{feat.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
