import { useState } from 'react';
import {
  ChevronIcon,
  FindIcon,
  FlowerIcon,
  InkIcon,
  LampIcon,
  PageIcon,
  TrayIcon,
} from './MachineIcons';
import styles from './MachineToolbar.module.css';

export type MachineAction = 'box' | 'prompts' | 'new' | 'find' | 'lamp' | 'style';

interface MachineToolbarProps {
  lampOn: boolean;
  active?: MachineAction | null;
  dimmed?: boolean;
  bottom: string;
  onAction: (action: MachineAction) => void;
}

const ITEMS: { action: MachineAction; label: string; Icon: typeof TrayIcon }[] = [
  { action: 'box', label: 'Box of pages', Icon: TrayIcon },
  { action: 'prompts', label: 'Need a first line? Prompts', Icon: FlowerIcon },
  { action: 'new', label: 'New page', Icon: PageIcon },
  { action: 'find', label: 'Find in pages', Icon: FindIcon },
  { action: 'lamp', label: 'Desk lamp', Icon: LampIcon },
];

/** Glass pill under the sheet, exactly like the app's tool tray. */
export function MachineToolbar({ lampOn, active = null, dimmed = false, bottom, onAction }: MachineToolbarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <nav
      className={[styles.wrap, dimmed ? styles.dimmed : ''].join(' ')}
      style={{ bottom }}
      aria-label="Typewriter tools"
    >
      <div
        className={[styles.pill, collapsed ? styles.collapsed : ''].join(' ')}
        role="toolbar"
        aria-label="Writing controls"
        data-testid="machine-toolbar"
      >
        <button
          type="button"
          className={`${styles.btn} ${styles.chevron}`}
          aria-label={collapsed ? 'Show tools' : 'Hide tools'}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((c) => !c)}
        >
          <ChevronIcon />
        </button>

        <div className={styles.items} aria-hidden={collapsed}>
          {ITEMS.map(({ action, label, Icon }) => (
            <button
              key={action}
              type="button"
              tabIndex={collapsed ? -1 : 0}
              className={[
                styles.btn,
                active === action ? styles.active : '',
                action === 'lamp' && lampOn ? styles.lampLit : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={action === 'lamp' ? (lampOn ? 'Turn the lamp off' : 'Turn the lamp on') : label}
              aria-pressed={action === 'lamp' ? lampOn : active === action}
              data-action={action}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onAction(action)}
            >
              <Icon />
            </button>
          ))}
          <span className={styles.gap} />
          <button
            type="button"
            tabIndex={collapsed ? -1 : 0}
            className={[styles.btn, active === 'style' ? styles.active : ''].join(' ')}
            aria-label="Paper, ribbon and sound"
            aria-pressed={active === 'style'}
            data-action="style"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onAction('style')}
          >
            <InkIcon width={20} height={20} />
          </button>
        </div>
      </div>
    </nav>
  );
}
