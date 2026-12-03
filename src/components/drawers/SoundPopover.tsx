import { SoundIcon } from '../icons/PlatenIcons';
import styles from './DrawerShared.module.css';

interface SoundPopoverProps {
  enabled: boolean;
  volume: number;
  onToggleEnabled: (next: boolean) => void;
  onChangeVolume: (next: number) => void;
  onTestBell: () => void;
  onClose: () => void;
}

export function SoundPopover({
  enabled,
  volume,
  onToggleEnabled,
  onChangeVolume,
  onTestBell,
  onClose,
}: SoundPopoverProps) {
  return (
    <section
      className={styles.popover}
      role="dialog"
      aria-label="Sound settings"
    >
      <div className={styles.popoverHeader}>
        <div className={styles.popoverTitleRow}>
          <SoundIcon muted={!enabled} />
          <h2 className={styles.popoverTitle}>Typewriter Sound</h2>
        </div>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close sound settings"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className={styles.controlRow}>
        <label htmlFor="platen-sound-toggle" className={styles.label}>
          Mechanical key &amp; bell audio
        </label>
        <button
          id="platen-sound-toggle"
          type="button"
          role="switch"
          aria-checked={enabled}
          className={[styles.switchBtn, enabled ? styles.switchOn : '']
            .filter(Boolean)
            .join(' ')}
          onClick={() => onToggleEnabled(!enabled)}
        >
          <span className={styles.switchThumb} />
          <span className={styles.switchText}>{enabled ? 'On' : 'Off'}</span>
        </button>
      </div>

      <div className={styles.controlCol}>
        <div className={styles.labelRow}>
          <label htmlFor="platen-sound-volume" className={styles.label}>
            Volume
          </label>
          <span className={styles.valueTag}>{Math.round(volume * 100)}%</span>
        </div>
        <input
          id="platen-sound-volume"
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          disabled={!enabled}
          className={styles.rangeInput}
          onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
        />
      </div>

      <div className={styles.footerActions}>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={onTestBell}
        >
          Ring carriage bell
        </button>
      </div>
    </section>
  );
}
