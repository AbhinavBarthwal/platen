import { Link } from 'react-router-dom';
import { ThemeIcon } from '../components/icons/PlatenIcons';
import { FaqSection } from '../components/landing/FaqSection';
import { FeaturesGrid } from '../components/landing/FeaturesGrid';
import { Footer } from '../components/landing/Footer';
import { HeroSection } from '../components/landing/HeroSection';
import styles from '../components/landing/Landing.module.css';
import { ScrollStory } from '../components/landing/ScrollStory';
import { TestimonialsPlaceholder } from '../components/landing/TestimonialsPlaceholder';
import { useTheme } from '../hooks/useTheme';

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className={styles.page}>
      <header className={styles.navBar}>
        <div className={styles.navInner}>
          <Link to="/" className={styles.brand}>
            Platen
          </Link>

          <nav className={styles.navLinks} aria-label="Landing sections">
            <a href="#how-it-feels" className={styles.navAnchor}>
              How it feels
            </a>
            <a href="#features" className={styles.navAnchor}>
              Features
            </a>
            <a href="#faq" className={styles.navAnchor}>
              FAQ
            </a>
          </nav>

          <div className={styles.navActions}>
            <button
              type="button"
              className={styles.themeBtn}
              aria-label={`Switch to ${theme === 'day' ? 'night' : 'day'} theme`}
              onClick={toggleTheme}
            >
              <ThemeIcon theme={theme} />
            </button>
            <Link to="/write" className={styles.navCta}>
              Start writing
            </Link>
          </div>
        </div>
      </header>

      <main>
        <HeroSection theme={theme} />
        <ScrollStory />
        <FeaturesGrid />
        <TestimonialsPlaceholder />
        <FaqSection />
      </main>

      <Footer />
    </div>
  );
}
