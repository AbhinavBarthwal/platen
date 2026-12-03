import { useCallback, useEffect, useRef, useState } from 'react';
import { ExportModal } from '../components/drawers/ExportModal';
import { FindBar } from '../components/drawers/FindBar';
import { PagesDrawer } from '../components/drawers/PagesDrawer';
import { PromptsDrawer } from '../components/drawers/PromptsDrawer';
import { SoundPopover } from '../components/drawers/SoundPopover';
import { StylePopover } from '../components/drawers/StylePopover';
import { CarriageRod } from '../components/typewriter/CarriageRod';
import { PaperSheet } from '../components/typewriter/PaperSheet';
import { Toolbar, type ToolbarAction } from '../components/typewriter/Toolbar';
import { TopBar } from '../components/typewriter/TopBar';
import {
  TypewriterEditor,
  type CaretPosition,
} from '../components/typewriter/TypewriterEditor';
import { useAutoHideToolbar } from '../hooks/useAutoHideToolbar';
import { usePages } from '../hooks/usePages';
import { useTheme } from '../hooks/useTheme';
import { useTypewriterAudio } from '../hooks/useTypewriterAudio';
import { useTypewriterPhysics } from '../hooks/useTypewriterPhysics';
import { useVisualViewport } from '../hooks/useVisualViewport';
import { countChars, trimToCap } from '../lib/cap';
import {
  recordExportCompleted,
  recordFirstKeystrokeLatency,
  recordSessionReached50Chars,
  recordSessionVisit,
} from '../lib/metrics';
import { MAX_PAGE_CHARS } from '../types/page';
import styles from './WritePage.module.css';

type ActiveOverlay = ToolbarAction | 'export' | null;

export function WritePage() {
  const { theme, toggleTheme } = useTheme();
  const { height: viewportHeight, offsetTop } = useVisualViewport();
  const audio = useTypewriterAudio();
  const physics = useTypewriterPhysics();
  const {
    pages,
    activePage,
    ready,
    updateActiveText,
    updateActiveSettings,
    createPage,
    selectPage,
    renamePage,
    deletePage,
  } = usePages();

  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [caretPos, setCaretPos] = useState<CaretPosition>({
    xPercent: 8,
    xPx: 0,
    yPx: 0,
    isReturn: false,
  });
  const [selectionTarget, setSelectionTarget] = useState<{
    start: number;
    end: number;
    seq: number;
  } | null>(null);
  const [jamShaking, setJamShaking] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const columnRef = useRef<HTMLDivElement | null>(null);
  const jamTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mountedAtRef = useRef<number>(Date.now());
  const firstKeyRecordedRef = useRef(false);
  const fiftyCharsRecordedRef = useRef(false);
  const selectionSeqRef = useRef(0);

  const text = activePage.text;
  const charCount = countChars(text);
  const isPageFull = charCount >= MAX_PAGE_CHARS;

  const {
    hidden: toolbarHidden,
    reveal: revealToolbar,
    scheduleHideAfterTyping,
  } = useAutoHideToolbar(isPageFull || activeOverlay !== null);

  useEffect(() => {
    recordSessionVisit();
    return () => {
      if (jamTimerRef.current) window.clearTimeout(jamTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!activeOverlay) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveOverlay(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeOverlay]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  const audioTrigger = audio.trigger;
  const triggerPhysics = physics.triggerPhysics;

  const handleTypingActivity = useCallback(
    (kind: 'key' | 'space' | 'return' | 'ratchet') => {
      audioTrigger(kind);
      triggerPhysics(kind);
    },
    [audioTrigger, triggerPhysics]
  );

  const handleJam = useCallback(() => {
    audioTrigger('jam');
    triggerPhysics('key');
    setJamShaking(false);
    requestAnimationFrame(() => setJamShaking(true));
    if (jamTimerRef.current) {
      window.clearTimeout(jamTimerRef.current);
    }
    jamTimerRef.current = window.setTimeout(() => {
      setJamShaking(false);
    }, 280);
    revealToolbar();
  }, [audioTrigger, triggerPhysics, revealToolbar]);

  const handlePasteTrim = useCallback(
    (trimmedCount: number) => {
      const noun = trimmedCount === 1 ? 'character' : 'characters';
      showToast(
        `Trimmed ${trimmedCount.toLocaleString()} ${noun} to fit the 3,000-character page.`
      );
    },
    [showToast]
  );

  const handleChangeText = useCallback(
    (nextText: string) => {
      if (!firstKeyRecordedRef.current && nextText.length > 0) {
        firstKeyRecordedRef.current = true;
        recordFirstKeystrokeLatency(Date.now() - mountedAtRef.current);
      }
      if (!fiftyCharsRecordedRef.current && countChars(nextText) >= 50) {
        fiftyCharsRecordedRef.current = true;
        recordSessionReached50Chars();
      }
      updateActiveText(nextText);
      if (nextText.length > 0) {
        scheduleHideAfterTyping();
      } else {
        revealToolbar();
      }
    },
    [revealToolbar, scheduleHideAfterTyping, updateActiveText]
  );

  const handleNewPage = useCallback(async () => {
    await createPage();
    setJamShaking(false);
    setToastMessage(null);
    setActiveOverlay(null);
    revealToolbar();
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }, [createPage, revealToolbar]);

  const handleCaretMove = useCallback((pos: CaretPosition) => {
    setCaretPos(pos);
    if (columnRef.current) {
      const clamped = Math.min(93, Math.max(7, pos.xPercent));
      columnRef.current.style.setProperty('--lamp-x', `${clamped.toFixed(2)}%`);
    }
  }, []);

  const handleInsertPrompt = useCallback(
    async (promptText: string, mode: 'append' | 'new-page') => {
      if (mode === 'new-page') {
        await createPage({ text: `${promptText}\n\n` });
        setActiveOverlay(null);
        requestAnimationFrame(() => textareaRef.current?.focus());
        return;
      }

      const separator = text.length > 0 && !text.endsWith('\n') ? '\n\n' : '';
      const combined = `${text}${separator}${promptText}\n`;
      const trimmed = trimToCap(combined, MAX_PAGE_CHARS);
      updateActiveText(trimmed.text);
      if (trimmed.trimmedCount > 0) {
        handlePasteTrim(trimmed.trimmedCount);
      }
      setActiveOverlay(null);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [createPage, handlePasteTrim, text, updateActiveText]
  );

  const handleJumpToRange = useCallback((start: number, end: number) => {
    setSelectionTarget({ start, end, seq: ++selectionSeqRef.current });
  }, []);

  const handleSwitchToMatch = useCallback(
    async (pageId: string, start: number, end: number) => {
      await selectPage(pageId);
      requestAnimationFrame(() => {
        setSelectionTarget({ start, end, seq: ++selectionSeqRef.current });
      });
    },
    [selectPage]
  );

  const handleToolbarAction = (action: ToolbarAction) => {
    revealToolbar();
    if (action === 'theme') {
      toggleTheme();
      return;
    }
    setActiveOverlay((prev) => (prev === action ? null : action));
  };

  return (
    <div
      className={styles.workspace}
      style={
        viewportHeight
          ? {
              height: `${viewportHeight}px`,
              transform: offsetTop ? `translateY(${offsetTop}px)` : undefined,
            }
          : undefined
      }
    >
      <TopBar
        charCount={charCount}
        onExportClick={() => {
          revealToolbar();
          setActiveOverlay((prev) => (prev === 'export' ? null : 'export'));
        }}
      />

      <main className={styles.stage}>
        <div ref={columnRef} className={styles.typewriterColumn}>
          <PaperSheet
            paperColor={activePage.settings.paperColor}
            isEmpty={!ready}
            jamShaking={jamShaking}
            lampActive={theme === 'night'}
            isTypingActive={physics.isTypingActive}
            strikeTick={physics.strikeTick}
            feedTick={physics.feedTick}
          >
            {ready && (
              <TypewriterEditor
                key={activePage.id}
                text={text}
                fontSize={activePage.settings.fontSize}
                ribbonColor={activePage.settings.ribbonColor}
                strictMode={activePage.settings.strictMode}
                selectionTarget={selectionTarget}
                onChangeText={handleChangeText}
                onTypingActivity={handleTypingActivity}
                onJam={handleJam}
                onPasteTrim={handlePasteTrim}
                onCaretMove={handleCaretMove}
                textareaRef={textareaRef}
              />
            )}
            {isPageFull && (
              <div className={styles.jamBanner} role="status" aria-live="polite">
                <span>Page full. Start a new one.</span>
                <button
                  type="button"
                  className={styles.newPageBtn}
                  onClick={() => void handleNewPage()}
                >
                  New page
                </button>
              </div>
            )}
          </PaperSheet>

          <CarriageRod
            headOffsetPercent={caretPos.xPercent}
            isReturning={caretPos.isReturn}
            jammed={isPageFull}
            jamShaking={jamShaking}
            strikeTick={physics.strikeTick}
          />
        </div>
      </main>

      {(toastMessage || (audio.showEnableHint && !audio.enabled && !activeOverlay)) && (
        <div className={styles.topAlerts}>
          {toastMessage && (
            <div className={styles.toast} role="status" aria-live="polite">
              {toastMessage}
            </div>
          )}

          {audio.showEnableHint && !audio.enabled && !activeOverlay && (
            <div className={styles.soundHint} role="status" aria-live="polite">
              <span>Typewriter sound is muted.</span>
              <button
                type="button"
                className={styles.hintEnableBtn}
                onClick={() => {
                  void audio.setSoundEnabled(true);
                  textareaRef.current?.focus();
                }}
              >
                Enable sound
              </button>
              <button
                type="button"
                className={styles.hintDismissBtn}
                aria-label="Dismiss sound hint"
                onClick={audio.dismissHint}
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}

      {activeOverlay === 'sound' && (
        <SoundPopover
          enabled={audio.enabled}
          volume={audio.volume}
          onToggleEnabled={(next) => void audio.setSoundEnabled(next)}
          onChangeVolume={audio.setVolume}
          onTestBell={() => void audio.testBell()}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {activeOverlay === 'prompts' && (
        <PromptsDrawer
          hasExistingText={text.trim().length > 0}
          onInsertPrompt={(promptText, mode) =>
            void handleInsertPrompt(promptText, mode)
          }
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {activeOverlay === 'pages' && (
        <PagesDrawer
          pages={pages}
          activePageId={activePage.id}
          onSelectPage={(id) => {
            void selectPage(id).then(() => {
              setActiveOverlay(null);
              requestAnimationFrame(() => textareaRef.current?.focus());
            });
          }}
          onCreatePage={() => void handleNewPage()}
          onRenamePage={(id, title) => void renamePage(id, title)}
          onDeletePage={(id) => void deletePage(id)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {activeOverlay === 'find' && (
        <FindBar
          pages={pages}
          activePage={activePage}
          onJumpToRange={handleJumpToRange}
          onSwitchToMatch={(id, start, end) =>
            void handleSwitchToMatch(id, start, end)
          }
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {activeOverlay === 'style' && (
        <StylePopover
          settings={activePage.settings}
          onChange={(patch) => updateActiveSettings(patch)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {activeOverlay === 'export' && (
        <ExportModal
          page={activePage}
          theme={theme}
          onExportSuccess={(kind, outcome) => {
            recordExportCompleted();
            if (kind === 'txt') {
              showToast('Downloaded .txt page.');
            } else {
              showToast(
                outcome === 'shared'
                  ? 'Page image ready to share.'
                  : 'Downloaded 1080×1350 PNG.'
              );
            }
          }}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      <Toolbar
        theme={theme}
        soundEnabled={audio.enabled}
        activeDrawer={activeOverlay === 'export' ? null : activeOverlay}
        hidden={toolbarHidden}
        onAction={handleToolbarAction}
      />
    </div>
  );
}
