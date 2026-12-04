import { MAX_PAGE_CHARS, WARNING_PAGE_CHARS } from '../../types/page';
import { BackIcon, ShareIcon } from './MachineIcons';
import styles from './MachineHeader.module.css';

interface MachineHeaderProps {
  charCount: number;
  onDesk: boolean;
  onBack: () => void;
  onShare: () => void;
}

export function MachineHeader({ charCount, onDesk, onBack, onShare }: MachineHeaderProps) {
  const warn = charCount >= WARNING_PAGE_CHARS && charCount < MAX_PAGE_CHARS;
  const full = charCount >= MAX_PAGE_CHARS;
  return (
    <header className={[styles.header, onDesk ? styles.onDesk : ''].join(' ')}>
      <button type="button" className={styles.icon} aria-label="Back to the box" onClick={onBack}>
        <BackIcon />
      </button>
      <div className={styles.right}>
        <span
          className={[styles.counter, warn ? styles.warn : '', full ? styles.full : ''].join(' ')}
          aria-live="polite"
        >
          {charCount.toLocaleString()} / {MAX_PAGE_CHARS.toLocaleString()}
        </span>
        <button type="button" className={styles.icon} aria-label="Export or share page" onClick={onShare}>
          <ShareIcon />
        </button>
      </div>
    </header>
  );
}
