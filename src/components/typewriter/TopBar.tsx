import { Link } from 'react-router-dom';
import { MAX_PAGE_CHARS, WARNING_PAGE_CHARS } from '../../types/page';
import { ArrowLeftIcon, ExportShareIcon } from '../icons/PlatenIcons';
import styles from './TopBar.module.css';

interface TopBarProps {
  charCount?: number;
  onExportClick?: () => void;
  exportDisabled?: boolean;
}

export function TopBar({
  charCount = 0,
  onExportClick,
  exportDisabled = false,
}: TopBarProps) {
  const isWarning = charCount >= WARNING_PAGE_CHARS && charCount < MAX_PAGE_CHARS;
  const isFull = charCount >= MAX_PAGE_CHARS;

  const counterClassName = [
    styles.counter,
    isWarning ? styles.counterWarning : '',
    isFull ? styles.counterFull : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header className={styles.topBar}>
      <Link
        to="/"
        className={styles.iconBtn}
        aria-label="Back to home"
        data-tooltip="Home"
      >
        <ArrowLeftIcon />
      </Link>

      <div className={styles.rightCluster}>
        <span className={counterClassName} aria-live="polite">
          {charCount.toLocaleString()} / {MAX_PAGE_CHARS.toLocaleString()}
        </span>

        <button
          type="button"
          className={styles.iconBtn}
          aria-label="Export or share page"
          data-tooltip="Export"
          onClick={onExportClick}
          disabled={exportDisabled}
        >
          <ExportShareIcon />
        </button>
      </div>
    </header>
  );
}
