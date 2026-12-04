import type {
  FontSize,
  PageSettings,
  PaperColor,
  RibbonColor,
} from '../../types/page';
import { StyleIcon } from '../icons/PlatenIcons';
import extraStyles from './DrawerExtras.module.css';
import styles from './DrawerShared.module.css';

interface StylePopoverProps {
  settings: PageSettings;
  onChange: (patch: Partial<PageSettings>) => void;
  onClose: () => void;
  /** Optional typewriter sound controls shown at the top of the popover. */
  sound?: {
    enabled: boolean;
    volume: number;
    onToggle: (next: boolean) => void;
    onVolume: (next: number) => void;
  };
}

const PAPER_OPTIONS: { id: PaperColor; label: string; hex: string }[] = [
  { id: 'cream', label: 'Cream', hex: '#F6EFE6' },
  { id: 'lilac', label: 'Lilac', hex: '#E9D9E6' },
  { id: 'grey', label: 'Grey', hex: '#E6E4E1' },
  { id: 'ink-blue', label: 'Ink-blue', hex: '#DCE4EE' },
];

const FONT_SIZES: FontSize[] = ['S', 'M', 'L'];
const RIBBON_COLORS: { id: RibbonColor; label: string }[] = [
  { id: 'black', label: 'Black' },
  { id: 'red', label: 'Red' },
];

export function StylePopover({
  settings,
  onChange,
  onClose,
  sound,
}: StylePopoverProps) {
  return (
    <section
      className={styles.popover}
      role="dialog"
      aria-label="Paper and ribbon style"
    >
      <div className={styles.popoverHeader}>
        <div className={styles.popoverTitleRow}>
          <StyleIcon />
          <h2 className={styles.popoverTitle}>Paper &amp; Ribbon Style</h2>
        </div>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close style settings"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {sound && (
        <div className={styles.controlRow}>
          <label htmlFor="platen-style-sound" className={styles.label}>
            Typewriter sound
          </label>
          <input
            type="range"
            min={0}
            max={100}
            aria-label="Sound volume"
            value={Math.round(sound.volume * 100)}
            disabled={!sound.enabled}
            className={styles.rangeInput}
            style={{ flex: 1, minWidth: 0 }}
            onChange={(e) => sound.onVolume(Number(e.target.value) / 100)}
          />
          <button
            id="platen-style-sound"
            type="button"
            role="switch"
            aria-checked={sound.enabled}
            className={[styles.switchBtn, sound.enabled ? styles.switchOn : '']
              .filter(Boolean)
              .join(' ')}
            onClick={() => sound.onToggle(!sound.enabled)}
          >
            <span className={styles.switchThumb} />
            <span className={styles.switchText}>{sound.enabled ? 'On' : 'Off'}</span>
          </button>
        </div>
      )}

      <div className={styles.controlCol}>
        <span className={styles.label}>Font size</span>
        <div className={extraStyles.segmentGroup} role="group" aria-label="Font size">
          {FONT_SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              className={[
                extraStyles.segmentBtn,
                settings.fontSize === sz ? extraStyles.segmentActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={settings.fontSize === sz}
              onClick={() => onChange({ fontSize: sz })}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.controlCol}>
        <span className={styles.label}>Paper colour</span>
        <div className={extraStyles.swatchRow} role="group" aria-label="Paper colour">
          {PAPER_OPTIONS.map((paper) => (
            <button
              key={paper.id}
              type="button"
              className={[
                extraStyles.paperSwatchBtn,
                settings.paperColor === paper.id
                  ? extraStyles.paperSwatchActive
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={settings.paperColor === paper.id}
              onClick={() => onChange({ paperColor: paper.id })}
            >
              <span
                className={extraStyles.swatchDot}
                style={{ backgroundColor: paper.hex }}
                aria-hidden="true"
              />
              <span>{paper.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.controlCol}>
        <span className={styles.label}>Ribbon ink</span>
        <div className={extraStyles.segmentGroup} role="group" aria-label="Ribbon ink">
          {RIBBON_COLORS.map((rib) => (
            <button
              key={rib.id}
              type="button"
              className={[
                extraStyles.segmentBtn,
                settings.ribbonColor === rib.id
                  ? extraStyles.segmentActive
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={settings.ribbonColor === rib.id}
              onClick={() => onChange({ ribbonColor: rib.id })}
            >
              {rib.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.controlRow}>
        <label htmlFor="platen-strict-toggle" className={styles.label}>
          Strict mode (no deleting, strike-through only)
        </label>
        <button
          id="platen-strict-toggle"
          type="button"
          role="switch"
          aria-checked={settings.strictMode}
          className={[
            styles.switchBtn,
            settings.strictMode ? styles.switchOn : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={() => onChange({ strictMode: !settings.strictMode })}
        >
          <span className={styles.switchThumb} />
          <span className={styles.switchText}>
            {settings.strictMode ? 'On' : 'Off'}
          </span>
        </button>
      </div>
    </section>
  );
}
