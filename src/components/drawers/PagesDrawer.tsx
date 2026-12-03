import { useState } from 'react';
import { countChars } from '../../lib/cap';
import { derivePageDisplayTitle } from '../../lib/storage';
import type { Page } from '../../types/page';
import { PagesIcon } from '../icons/PlatenIcons';
import extraStyles from './DrawerExtras.module.css';
import styles from './DrawerShared.module.css';

interface PagesDrawerProps {
  pages: Page[];
  activePageId: string;
  onSelectPage: (id: string) => void;
  onCreatePage: () => void;
  onRenamePage: (id: string, title: string) => void;
  onDeletePage: (id: string) => void;
  onClose: () => void;
}

function formatUpdatedAt(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function PagesDrawer({
  pages,
  activePageId,
  onSelectPage,
  onCreatePage,
  onRenamePage,
  onDeletePage,
  onClose,
}: PagesDrawerProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const startRename = (page: Page) => {
    setConfirmDeleteId(null);
    setRenamingId(page.id);
    setRenameDraft(page.title);
  };

  const commitRename = (id: string) => {
    onRenamePage(id, renameDraft);
    setRenamingId(null);
  };

  return (
    <section
      className={[styles.popover, styles.widePopover].join(' ')}
      role="dialog"
      aria-label="Saved pages"
    >
      <div className={styles.popoverHeader}>
        <div className={styles.popoverTitleRow}>
          <PagesIcon />
          <h2 className={styles.popoverTitle}>Pages ({pages.length})</h2>
        </div>
        <div className={extraStyles.rowActions}>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={onCreatePage}
          >
            + New page
          </button>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close pages"
            onClick={onClose}
          >
            ×
          </button>
        </div>
      </div>

      <div className={extraStyles.pageList}>
        {pages.map((page) => {
          const isActive = page.id === activePageId;
          const isRenaming = renamingId === page.id;
          const isConfirmingDelete = confirmDeleteId === page.id;
          const displayTitle = derivePageDisplayTitle(page);
          const chars = countChars(page.text);

          return (
            <div
              key={page.id}
              className={[
                extraStyles.pageRow,
                isActive ? extraStyles.pageRowActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {isRenaming ? (
                <form
                  className={extraStyles.pageRowMain}
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitRename(page.id);
                  }}
                >
                  <input
                    type="text"
                    className={extraStyles.textInput}
                    aria-label="Page title"
                    value={renameDraft}
                    maxLength={80}
                    autoFocus
                    onChange={(e) => setRenameDraft(e.target.value)}
                  />
                  <button type="submit" className={extraStyles.tinyDangerBtn}>
                    Save
                  </button>
                  <button
                    type="button"
                    className={extraStyles.tinyBtn}
                    onClick={() => setRenamingId(null)}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className={extraStyles.pageRowMain}>
                  <button
                    type="button"
                    className={extraStyles.pageSelectBtn}
                    onClick={() => onSelectPage(page.id)}
                  >
                    <span className={extraStyles.pageTitle}>
                      {displayTitle}
                    </span>
                    <span className={extraStyles.pageMeta}>
                      {chars.toLocaleString()} / 3,000 ·{' '}
                      {formatUpdatedAt(page.updatedAt)}
                    </span>
                  </button>

                  <div className={extraStyles.rowActions}>
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          className={extraStyles.tinyDangerBtn}
                          onClick={() => {
                            onDeletePage(page.id);
                            setConfirmDeleteId(null);
                          }}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className={extraStyles.tinyBtn}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={extraStyles.tinyBtn}
                          aria-label={`Rename ${displayTitle}`}
                          onClick={() => startRename(page)}
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          className={extraStyles.tinyBtn}
                          aria-label={`Delete ${displayTitle}`}
                          onClick={() => {
                            setRenamingId(null);
                            setConfirmDeleteId(page.id);
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
