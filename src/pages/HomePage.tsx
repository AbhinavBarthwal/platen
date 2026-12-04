import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FeedBlur } from '../components/machine/FeedBlur';
import { PlusIcon } from '../components/machine/MachineIcons';
import { Rod, rodMemory } from '../components/machine/Rod';
import { TabBar } from '../components/machine/TabBar';
import { usePagePhase } from '../components/shell/PageStack';
import { usePages } from '../hooks/usePages';
import { machineGeometry, useScreenMetrics } from '../hooks/useScreenMetrics';
import { useTheme } from '../hooks/useTheme';
import { countChars } from '../lib/cap';
import { derivePageDisplayTitle } from '../lib/storage';
import styles from './HomePage.module.css';

const PILL_H = 32;
const STRIKER_H = 24;

function shortDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** BOX — the app's home: every typed sheet, and a fresh one waiting at the carriage. */
export function HomePage() {
  const navigate = useNavigate();
  const phase = usePagePhase();
  const [mountPhase] = useState(phase);
  const screen = useScreenMetrics();
  useTheme();
  const { pages, createPage, selectPage, deletePage } = usePages();
  const [armedDelete, setArmedDelete] = useState<string | null>(null);
  const [rodFrom] = useState(() =>
    mountPhase === 'enter-pop' && rodMemory.y !== null && rodMemory.x !== null
      ? { y: rodMemory.y, x: rodMemory.x }
      : null
  );

  const written = useMemo(
    () =>
      pages
        .filter((p) => p.text.replace(/̶/g, '').trim().length > 0)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [pages]
  );

  const rodY = Math.round(Math.max(260, screen.vh * 0.58));
  const { machineW, overhang } = machineGeometry(screen.vw, 'M');
  const plusY = rodY - PILL_H / 2 - STRIKER_H - 58;

  const openPage = useCallback(
    async (id: string) => {
      await selectPage(id);
      navigate('/write', { state: { fromBox: true } });
    },
    [navigate, selectPage]
  );

  const feedNewSheet = useCallback(async () => {
    const blank = pages.find((p) => p.text.trim().length === 0);
    if (blank) await selectPage(blank.id);
    else await createPage();
    navigate('/write', { state: { fromBox: true } });
  }, [createPage, navigate, pages, selectPage]);

  return (
    <div
      className={styles.root}
      style={{
        ['--machine-w' as string]: `${machineW}px`,
        ['--rod-overhang' as string]: `${overhang}px`,
      }}
    >
      <div className={styles.paper} style={{ height: screen.vh }}>
        <div className={styles.grain} aria-hidden="true" />
        <div className={styles.specks} aria-hidden="true" />

        <header className={styles.header}>
          <h1 className={styles.title}>BOX</h1>
          <p className={styles.subtitle}>
            {written.length === 0
              ? 'A blank page is waiting.'
              : `${written.length} ${written.length === 1 ? 'page' : 'pages'} in the box.`}
          </p>
        </header>

        {written.length > 0 && (
          <ul className={styles.list} style={{ bottom: screen.vh - plusY + 10 }} aria-label="Saved pages">
            {written.map((p, i) => (
              <li key={p.id} className={styles.row} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <button type="button" className={styles.rowMain} onClick={() => void openPage(p.id)}>
                  <span className={styles.rowTitle}>{derivePageDisplayTitle(p)}</span>
                  <span className={styles.rowMeta}>
                    {shortDate(p.updatedAt)} · {countChars(p.text).toLocaleString()} / 3,000
                  </span>
                </button>
                <button
                  type="button"
                  className={[styles.rowDelete, armedDelete === p.id ? styles.armed : ''].join(' ')}
                  aria-label={armedDelete === p.id ? 'Confirm: throw this page away' : 'Throw this page away'}
                  onClick={() => {
                    if (armedDelete === p.id) {
                      setArmedDelete(null);
                      void deletePage(p.id);
                    } else {
                      setArmedDelete(p.id);
                      window.setTimeout(() => setArmedDelete((cur) => (cur === p.id ? null : cur)), 2600);
                    }
                  }}
                >
                  {armedDelete === p.id ? 'toss?' : '×'}
                </button>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          className={styles.plus}
          style={{ top: plusY }}
          aria-label="Feed a new sheet"
          onClick={() => void feedNewSheet()}
        >
          <PlusIcon width={26} height={26} />
        </button>

        <div className={styles.feedColumn} aria-hidden="true">
          <FeedBlur top={rodY + 3} />
        </div>

        <TabBar active="home" />
      </div>

      <div
        className={`${styles.rodHolder} ${phase === 'enter-pop' ? 'rodCounter-enter_pop' : ''}`}
        style={{ height: screen.vh }}
      >
        <Rod
          y={rodY}
          headX={machineW / 2}
          from={rodFrom}
          introDelayMs={40}
          hidden={phase === 'exit-push' || phase === 'exit-pop'}
          onHeadClick={() => void feedNewSheet()}
          headLabel="Feed a new sheet"
        />
      </div>
    </div>
  );
}
