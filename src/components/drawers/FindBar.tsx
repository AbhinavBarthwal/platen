import { useMemo, useState } from 'react';
import { derivePageDisplayTitle } from '../../lib/storage';
import type { Page } from '../../types/page';
import { FindIcon } from '../icons/PlatenIcons';
import extraStyles from './DrawerExtras.module.css';
import styles from './DrawerShared.module.css';

interface FindBarProps {
  pages: Page[];
  activePage: Page;
  onJumpToRange: (start: number, end: number) => void;
  onSwitchToMatch: (pageId: string, start: number, end: number) => void;
  onClose: () => void;
}

function findMatchIndices(haystack: string, needle: string): number[] {
  const q = needle.trim().toLowerCase();
  if (!q) return [];
  const lower = haystack.toLowerCase();
  const matches: number[] = [];
  let from = 0;
  while (from <= lower.length - q.length) {
    const idx = lower.indexOf(q, from);
    if (idx === -1) break;
    matches.push(idx);
    from = idx + Math.max(1, q.length);
  }
  return matches;
}

function buildSnippet(text: string, idx: number, len: number): string {
  const start = Math.max(0, idx - 22);
  const end = Math.min(text.length, idx + len + 34);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${text.slice(start, end).replace(/\n+/g, ' ')}${suffix}`;
}

export function FindBar({
  pages,
  activePage,
  onJumpToRange,
  onSwitchToMatch,
  onClose,
}: FindBarProps) {
  const [query, setQuery] = useState('');
  const [matchCursor, setMatchCursor] = useState(0);

  const trimmedQuery = query.trim();

  const currentMatches = useMemo(
    () => findMatchIndices(activePage.text, trimmedQuery),
    [activePage.text, trimmedQuery]
  );

  const otherPageMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    return pages
      .filter((p) => p.id !== activePage.id)
      .map((p) => {
        const indices = findMatchIndices(p.text, trimmedQuery);
        return { page: p, indices };
      })
      .filter((entry) => entry.indices.length > 0);
  }, [activePage.id, pages, trimmedQuery]);

  const activeIdx =
    currentMatches.length > 0 ? matchCursor % currentMatches.length : 0;

  const stepMatch = (delta: number) => {
    if (currentMatches.length === 0) return;
    const next =
      (activeIdx + delta + currentMatches.length) % currentMatches.length;
    setMatchCursor(next);
    const start = currentMatches[next];
    onJumpToRange(start, start + trimmedQuery.length);
  };

  return (
    <section
      className={[styles.popover, styles.widePopover].join(' ')}
      role="dialog"
      aria-label="Find in pages"
    >
      <div className={styles.popoverHeader}>
        <div className={styles.popoverTitleRow}>
          <FindIcon />
          <h2 className={styles.popoverTitle}>Find</h2>
        </div>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close find"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <input
        type="search"
        className={extraStyles.textInput}
        placeholder="Search this page and all saved pages…"
        aria-label="Search text"
        value={query}
        autoFocus
        onChange={(e) => {
          const val = e.target.value;
          setQuery(val);
          setMatchCursor(0);
          const q = val.trim();
          if (q) {
            const matches = findMatchIndices(activePage.text, q);
            if (matches.length > 0) {
              onJumpToRange(matches[0], matches[0] + q.length);
            }
          }
        }}
      />

      {trimmedQuery && (
        <div className={extraStyles.searchNav}>
          <span className={styles.valueTag} aria-live="polite">
            {currentMatches.length > 0
              ? `Match ${activeIdx + 1} of ${currentMatches.length} on this page`
              : 'No matches on this page'}
          </span>
          <div className={extraStyles.rowActions}>
            <button
              type="button"
              className={extraStyles.tinyBtn}
              disabled={currentMatches.length === 0}
              onClick={() => stepMatch(-1)}
            >
              Prev
            </button>
            <button
              type="button"
              className={extraStyles.tinyBtn}
              disabled={currentMatches.length === 0}
              onClick={() => stepMatch(1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {otherPageMatches.length > 0 && (
        <div className={styles.controlCol}>
          <span className={styles.label}>
            Other pages ({otherPageMatches.length})
          </span>
          <div className={extraStyles.snippetList}>
            {otherPageMatches.map(({ page, indices }) => (
              <button
                key={page.id}
                type="button"
                className={extraStyles.snippetBtn}
                onClick={() =>
                  onSwitchToMatch(
                    page.id,
                    indices[0],
                    indices[0] + trimmedQuery.length
                  )
                }
              >
                <span className={extraStyles.pageTitle}>
                  {derivePageDisplayTitle(page)} ({indices.length})
                </span>
                <span className={extraStyles.snippetText}>
                  {buildSnippet(page.text, indices[0], trimmedQuery.length)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
