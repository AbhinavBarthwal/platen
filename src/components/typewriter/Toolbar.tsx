import {
  Fragment,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { ThemeMode } from '../../types/page';
import {
  FindIcon,
  PagesIcon,
  PromptsIcon,
  SoundIcon,
  StyleIcon,
  ThemeIcon,
} from '../icons/PlatenIcons';
import styles from './Toolbar.module.css';

export type ToolbarAction =
  | 'sound'
  | 'prompts'
  | 'pages'
  | 'find'
  | 'style'
  | 'theme';

interface ToolbarProps {
  theme: ThemeMode;
  soundEnabled?: boolean;
  activeDrawer?: ToolbarAction | null;
  hidden?: boolean;
  onAction?: (action: ToolbarAction) => void;
}

interface DropletBox {
  left: number;
  top: number;
  width: number;
  height: number;
  visible: boolean;
}

const EMPTY_BOX: DropletBox = {
  left: 0,
  top: 0,
  width: 44,
  height: 44,
  visible: false,
};

function measureButtonBox(btn: HTMLButtonElement | null | undefined): DropletBox {
  if (!btn) return EMPTY_BOX;
  return {
    left: btn.offsetLeft,
    top: btn.offsetTop,
    width: btn.offsetWidth,
    height: btn.offsetHeight,
    visible: true,
  };
}

export function Toolbar({
  theme,
  soundEnabled = false,
  activeDrawer = null,
  hidden = false,
  onAction,
}: ToolbarProps) {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Partial<Record<ToolbarAction, HTMLButtonElement | null>>>({});

  const [hoveredAction, setHoveredAction] = useState<ToolbarAction | null>(null);
  const [hoverBox, setHoverBox] = useState<DropletBox>(EMPTY_BOX);
  const [activeBox, setActiveBox] = useState<DropletBox>(EMPTY_BOX);

  const syncBoxes = useCallback(() => {
    setHoverBox(
      hoveredAction ? measureButtonBox(btnRefs.current[hoveredAction]) : EMPTY_BOX
    );
    setActiveBox(
      activeDrawer ? measureButtonBox(btnRefs.current[activeDrawer]) : EMPTY_BOX
    );
  }, [activeDrawer, hoveredAction]);

  useLayoutEffect(() => {
    syncBoxes();
  }, [syncBoxes, theme]);

  useLayoutEffect(() => {
    const pill = pillRef.current;
    if (!pill || typeof ResizeObserver === 'undefined') return;
    let prevWidth = pill.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (pill.offsetWidth !== prevWidth) {
        prevWidth = pill.offsetWidth;
        setHoveredAction(null);
        setHoverBox(EMPTY_BOX);
      }
      syncBoxes();
    });
    observer.observe(pill);
    return () => observer.disconnect();
  }, [syncBoxes]);

  const handlePointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const pill = pillRef.current;
    if (!pill) return;
    const rect = pill.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    pill.style.setProperty('--glass-mx', `${x.toFixed(1)}%`);
    pill.style.setProperty('--glass-my', `${y.toFixed(1)}%`);
  }, []);

  const themeLabel =
    theme === 'day' ? 'Switch to night mode' : 'Switch to day mode';

  const items: {
    action: ToolbarAction;
    label: string;
    tooltip: string;
    pressed?: boolean;
    icon: React.ReactNode;
  }[] = [
    {
      action: 'sound',
      label: 'Sound settings',
      tooltip: 'Sound',
      pressed: activeDrawer === 'sound',
      icon: <SoundIcon muted={!soundEnabled} />,
    },
    {
      action: 'prompts',
      label: 'Writing prompts and ideas',
      tooltip: 'Prompts',
      pressed: activeDrawer === 'prompts',
      icon: <PromptsIcon />,
    },
    {
      action: 'pages',
      label: 'Saved pages',
      tooltip: 'Pages',
      pressed: activeDrawer === 'pages',
      icon: <PagesIcon />,
    },
    {
      action: 'find',
      label: 'Find in pages',
      tooltip: 'Find',
      pressed: activeDrawer === 'find',
      icon: <FindIcon />,
    },
    {
      action: 'style',
      label: 'Paper and ribbon style',
      tooltip: 'Style',
      pressed: activeDrawer === 'style',
      icon: <StyleIcon />,
    },
    {
      action: 'theme',
      label: themeLabel,
      tooltip: theme === 'day' ? 'Night' : 'Day',
      icon: <ThemeIcon theme={theme} />,
    },
  ];

  // When a drawer is open, hide hover tooltips so they never collide with the drawer above.
  const suppressTooltips = activeDrawer !== null;

  return (
    <nav
      className={[styles.toolbarWrap, hidden ? styles.hidden : '']
        .filter(Boolean)
        .join(' ')}
      aria-label="Typewriter tools"
    >
      <div
        ref={pillRef}
        className={styles.liquidPill}
        role="toolbar"
        aria-label="Writing controls"
        data-suppress-tooltips={suppressTooltips ? 'true' : 'false'}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoveredAction(null)}
      >
        {/* Specular refraction sheen layer */}
        <span className={styles.glassSpecular} aria-hidden="true" />

        {/* Persistent active pill behind whichever drawer is currently open */}
        <span
          className={[
            styles.activePill,
            activeBox.visible ? styles.activePillVisible : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            width: `${activeBox.width}px`,
            height: `${activeBox.height}px`,
            transform: `translate3d(${activeBox.left}px, ${activeBox.top}px, 0)`,
          }}
          aria-hidden="true"
        />

        {/* Sliding Apple-style Liquid Glass lens droplet on hover / focus */}
        <span
          data-testid="glass-droplet"
          className={[
            styles.glassDroplet,
            hoverBox.visible ? styles.glassDropletVisible : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            width: `${hoverBox.width}px`,
            height: `${hoverBox.height}px`,
            transform: `translate3d(${hoverBox.left}px, ${hoverBox.top}px, 0)`,
          }}
          aria-hidden="true"
        />

        {items.map((item, idx) => (
          <Fragment key={item.action}>
            {idx === items.length - 1 && (
              <span className={styles.divider} aria-hidden="true" />
            )}
            <button
              ref={(el) => {
                btnRefs.current[item.action] = el;
              }}
              type="button"
              className={styles.toolBtn}
              aria-label={item.label}
              aria-pressed={item.pressed}
              data-tooltip={item.tooltip}
              onPointerEnter={() => setHoveredAction(item.action)}
              onFocus={() => setHoveredAction(item.action)}
              onBlur={() => setHoveredAction(null)}
              onClick={() => onAction?.(item.action)}
            >
              {item.icon}
            </button>
          </Fragment>
        ))}
      </div>
    </nav>
  );
}
