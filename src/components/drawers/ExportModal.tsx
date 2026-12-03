import { useEffect, useState } from 'react';
import {
  exportPageAsTxt,
  renderPageToCanvas,
  shareOrDownloadPng,
} from '../../lib/export';
import type { Page, ThemeMode } from '../../types/page';
import { ExportShareIcon } from '../icons/PlatenIcons';
import styles from './DrawerShared.module.css';

interface ExportModalProps {
  page: Page;
  theme: ThemeMode;
  onExportSuccess: (kind: 'png' | 'txt', outcome?: 'shared' | 'downloaded') => void;
  onClose: () => void;
}

export function ExportModal({
  page,
  theme,
  onExportSuccess,
  onClose,
}: ExportModalProps) {
  const [includeWatermark, setIncludeWatermark] = useState(true);
  const [matchNightTheme, setMatchNightTheme] = useState(theme === 'night');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const supportsFileShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  useEffect(() => {
    let active = true;
    async function buildPreview() {
      try {
        const canvas = await renderPageToCanvas(page, {
          includeWatermark,
          matchNightTheme,
          theme,
        });
        if (!active) return;
        setPreviewUrl(canvas.toDataURL('image/png'));
      } catch {
        /* Ignore preview render errors in unsupported test environments. */
      }
    }
    void buildPreview();
    return () => {
      active = false;
    };
  }, [includeWatermark, matchNightTheme, page, theme]);

  const handlePngExport = async () => {
    setBusy(true);
    try {
      const outcome = await shareOrDownloadPng(page, {
        includeWatermark,
        matchNightTheme,
        theme,
      });
      onExportSuccess('png', outcome);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleTxtExport = () => {
    exportPageAsTxt(page);
    onExportSuccess('txt');
    onClose();
  };

  return (
    <section
      className={[styles.popover, styles.widePopover].join(' ')}
      role="dialog"
      aria-label="Export and share page"
    >
      <div className={styles.popoverHeader}>
        <div className={styles.popoverTitleRow}>
          <ExportShareIcon />
          <h2 className={styles.popoverTitle}>Export &amp; Share</h2>
        </div>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close export dialog"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {previewUrl && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            background: 'var(--bg-canvas)',
            borderRadius: '10px',
            padding: '8px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <img
            src={previewUrl}
            alt="Preview of exported 1080 by 1350 typewriter page image"
            style={{
              width: '148px',
              height: '185px',
              objectFit: 'contain',
              borderRadius: '6px',
            }}
          />
        </div>
      )}

      <div className={styles.controlRow}>
        <label htmlFor="platen-watermark-toggle" className={styles.label}>
          Include Platen watermark
        </label>
        <button
          id="platen-watermark-toggle"
          type="button"
          role="switch"
          aria-checked={includeWatermark}
          className={[styles.switchBtn, includeWatermark ? styles.switchOn : '']
            .filter(Boolean)
            .join(' ')}
          onClick={() => setIncludeWatermark((v) => !v)}
        >
          <span className={styles.switchThumb} />
          <span className={styles.switchText}>
            {includeWatermark ? 'On' : 'Off'}
          </span>
        </button>
      </div>

      {theme === 'night' && (
        <div className={styles.controlRow}>
          <label htmlFor="platen-night-export-toggle" className={styles.label}>
            Render in Night plum card
          </label>
          <button
            id="platen-night-export-toggle"
            type="button"
            role="switch"
            aria-checked={matchNightTheme}
            className={[
              styles.switchBtn,
              matchNightTheme ? styles.switchOn : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setMatchNightTheme((v) => !v)}
          >
            <span className={styles.switchThumb} />
            <span className={styles.switchText}>
              {matchNightTheme ? 'On' : 'Off'}
            </span>
          </button>
        </div>
      )}

      <div className={styles.footerActions}>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={handleTxtExport}
        >
          Download .txt
        </button>
        <button
          type="button"
          className={styles.primaryBtn}
          disabled={busy}
          onClick={() => void handlePngExport()}
        >
          {supportsFileShare ? 'Share / Save PNG' : 'Download PNG (1080×1350)'}
        </button>
      </div>
    </section>
  );
}
