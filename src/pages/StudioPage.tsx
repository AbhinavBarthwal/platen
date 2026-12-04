import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { TabBar } from '../components/machine/TabBar';
import { usePages } from '../hooks/usePages';
import { useScreenMetrics } from '../hooks/useScreenMetrics';
import { useTheme } from '../hooks/useTheme';
import { useTypewriterAudio } from '../hooks/useTypewriterAudio';
import { countChars } from '../lib/cap';
import type { FontSize, PaperColor, RibbonColor } from '../types/page';
import styles from './StudioPage.module.css';

const PAPERS: { id: PaperColor; label: string; hex: string }[] = [
  { id: 'cream', label: 'Cream', hex: '#F6EFE6' },
  { id: 'lilac', label: 'Lilac', hex: '#E9D9E6' },
  { id: 'grey', label: 'Grey', hex: '#E6E4E1' },
  { id: 'ink-blue', label: 'Blue', hex: '#DCE4EE' },
];

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function Choice<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className={styles.choice} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={[styles.key, value === o.id ? styles.keyOn : ''].join(' ')}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** STUDIO — tune the machine and see what has been typed. */
export function StudioPage() {
  const screen = useScreenMetrics();
  const { theme, setTheme } = useTheme();
  const audio = useTypewriterAudio();
  const { pages, activePage, updateActiveSettings } = usePages();
  const s = activePage.settings;

  const stats = useMemo(() => {
    const written = pages.filter((p) => p.text.replace(/̶/g, '').trim().length > 0);
    const chars = written.map((p) => countChars(p.text.replace(/̶/g, '')));
    const days = new Set<string>();
    written.forEach((p) => {
      days.add(dayKey(p.createdAt));
      days.add(dayKey(p.updatedAt));
    });
    let streak = 0;
    const cursor = new Date();
    if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
    while (days.has(dayKey(cursor.getTime()))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return {
      pages: written.length,
      chars: chars.reduce((a, b) => a + b, 0),
      longest: chars.length ? Math.max(...chars) : 0,
      days: days.size,
      streak,
    };
  }, [pages]);

  const rows: [string, string][] = [
    ['Pages in the box', stats.pages.toLocaleString()],
    ['Characters on paper', stats.chars.toLocaleString()],
    ['Longest sheet', `${stats.longest.toLocaleString()} / 3,000`],
    ['Days at the machine', stats.days.toLocaleString()],
    ['Current streak', `${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`],
  ];

  return (
    <div className={styles.root}>
      <div className={styles.paper} style={{ height: screen.vh }}>
        <div className={styles.scroll}>
          <header className={styles.header}>
            <h1 className={styles.title}>STUDIO</h1>
            <p className={styles.subtitle}>Tune the machine.</p>
          </header>

          <section className={styles.section} aria-labelledby="studio-machine">
            <h2 id="studio-machine" className={styles.heading}>
              Machine
            </h2>
            <div className={styles.field}>
              <span>Lamp</span>
              <Choice
                label="Lamp"
                value={theme}
                options={[
                  { id: 'day', label: 'Day' },
                  { id: 'night', label: 'Night' },
                ]}
                onChange={setTheme}
              />
            </div>
            <div className={styles.field}>
              <span>Sound</span>
              <Choice
                label="Sound"
                value={audio.enabled ? 'on' : 'off'}
                options={[
                  { id: 'on', label: 'On' },
                  { id: 'off', label: 'Off' },
                ]}
                onChange={(v) => void audio.setSoundEnabled(v === 'on')}
              />
            </div>
            <div className={styles.field}>
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                aria-label="Volume"
                className={styles.range}
                value={Math.round(audio.volume * 100)}
                disabled={!audio.enabled}
                onChange={(e) => audio.setVolume(Number(e.target.value) / 100)}
              />
            </div>
            <div className={styles.field}>
              <span>Strict mode</span>
              <Choice
                label="Strict mode"
                value={s.strictMode ? 'on' : 'off'}
                options={[
                  { id: 'off', label: 'Off' },
                  { id: 'on', label: 'On' },
                ]}
                onChange={(v) => updateActiveSettings({ strictMode: v === 'on' })}
              />
            </div>
            <p className={styles.note}>Strict mode strikes through instead of erasing.</p>
          </section>

          <section className={styles.section} aria-labelledby="studio-paper">
            <h2 id="studio-paper" className={styles.heading}>
              Paper &amp; ribbon
            </h2>
            <div className={styles.field}>
              <span>Paper</span>
              <div className={styles.swatches} role="group" aria-label="Paper colour">
                {PAPERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={[styles.swatch, s.paperColor === p.id ? styles.swatchOn : ''].join(' ')}
                    style={{ background: p.hex }}
                    aria-label={p.label}
                    aria-pressed={s.paperColor === p.id}
                    onClick={() => updateActiveSettings({ paperColor: p.id })}
                  />
                ))}
              </div>
            </div>
            <div className={styles.field}>
              <span>Ribbon</span>
              <Choice<RibbonColor>
                label="Ribbon"
                value={s.ribbonColor}
                options={[
                  { id: 'black', label: 'Black' },
                  { id: 'red', label: 'Red' },
                ]}
                onChange={(v) => updateActiveSettings({ ribbonColor: v })}
              />
            </div>
            <div className={styles.field}>
              <span>Type size</span>
              <Choice<FontSize>
                label="Type size"
                value={s.fontSize}
                options={[
                  { id: 'S', label: 'S' },
                  { id: 'M', label: 'M' },
                  { id: 'L', label: 'L' },
                ]}
                onChange={(v) => updateActiveSettings({ fontSize: v })}
              />
            </div>
          </section>

          <section className={styles.section} aria-labelledby="studio-numbers">
            <h2 id="studio-numbers" className={styles.heading}>
              Numbers
            </h2>
            <dl className={styles.ledger}>
              {rows.map(([k, v]) => (
                <div key={k} className={styles.ledgerRow}>
                  <dt>{k}</dt>
                  <span className={styles.leader} aria-hidden="true" />
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <p className={styles.footer}>
            Pages stay on this device. <Link to="/about">About Platen</Link>
          </p>
        </div>

        <TabBar active="studio" />
      </div>
    </div>
  );
}
