import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ExportModal } from '../components/drawers/ExportModal';
import { FindBar } from '../components/drawers/FindBar';
import { PromptsDrawer } from '../components/drawers/PromptsDrawer';
import { StylePopover } from '../components/drawers/StylePopover';
import { FeedBlur } from '../components/machine/FeedBlur';
import { Lamp } from '../components/machine/Lamp';
import { MachineHeader } from '../components/machine/MachineHeader';
import { MachineToolbar, type MachineAction } from '../components/machine/MachineToolbar';
import { Platen, type PlatenCaret, type PlatenHandle, type TypingKind } from '../components/machine/Platen';
import { Rod, rodMemory } from '../components/machine/Rod';
import { Sheet } from '../components/machine/Sheet';
import { PAGE_SLIDE_MS, usePagePhase } from '../components/shell/PageStack';
import { usePages } from '../hooks/usePages';
import { machineGeometry, useScreenMetrics } from '../hooks/useScreenMetrics';
import { useTheme } from '../hooks/useTheme';
import { useTypewriterAudio } from '../hooks/useTypewriterAudio';
import { useTypewriterPhysics } from '../hooks/useTypewriterPhysics';
import { countChars, trimToCap } from '../lib/cap';
import {
  recordExportCompleted,
  recordFirstKeystrokeLatency,
  recordSessionReached50Chars,
  recordSessionVisit,
} from '../lib/metrics';
import { MAX_PAGE_CHARS } from '../types/page';
import styles from './WritePage.module.css';

type Overlay = 'prompts' | 'find' | 'style' | 'export' | null;

const PAPER_HEX: Record<string, string> = {
  cream: '#F6EFE6',
  lilac: '#E9D9E6',
  grey: '#E6E4E1',
  'ink-blue': '#DCE4EE',
};

const PILL_H = 32;
const STRIKER_H = 24;
const TOOLBAR_H = 46;
const TOOLBAR_GAP = 14;
const HEADER_H = 56;
const UNFOCUSED_PAPER_TOP = -160;

const easeOutBack = (t: number) => {
  const c1 = 1.05;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export function WritePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const phase = usePagePhase();
  const [mountPhase] = useState(phase);
  const { theme, toggleTheme } = useTheme();
  const screen = useScreenMetrics();
  const audio = useTypewriterAudio();
  const physics = useTypewriterPhysics();
  const {
    pages,
    activePage,
    updateActiveText,
    updateActiveSettings,
    createPage,
    selectPage,
  } = usePages();

  const [focused, setFocused] = useState(false);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [caret, setCaret] = useState<PlatenCaret>({ x: -1, line: 0, column: 0, isReturn: false });
  const [returning, setReturning] = useState(false);
  const [speedy, setSpeedy] = useState(false);
  const [bellTick, setBellTick] = useState(0);
  const [jamShaking, setJamShaking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [selectionTarget, setSelectionTarget] = useState<{ start: number; end: number; seq: number } | null>(null);
  const [flowerHost, setFlowerHost] = useState<HTMLDivElement | null>(null);
  const [sheetIn, setSheetIn] = useState(0);
  const [gliding, setGliding] = useState(mountPhase === 'enter-push' && rodMemory.y !== null);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const machineRef = useRef<HTMLDivElement | null>(null);
  const platenRef = useRef<PlatenHandle | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const keyTimesRef = useRef<number[]>([]);
  const timers = useRef<Record<string, number>>({});
  const mountedAt = useRef(Date.now());
  const firstKey = useRef(false);
  const fifty = useRef(false);
  const selSeq = useRef(0);
  const rodFrom = useRef(
    mountPhase === 'enter-push' && rodMemory.y !== null && rodMemory.x !== null
      ? { y: rodMemory.y, x: rodMemory.x }
      : null
  );

  const text = activePage.text;
  const charCount = countChars(text);
  const isFull = charCount >= MAX_PAGE_CHARS;
  const lampOn = theme === 'night';

  /* ——————————————— geometry ——————————————— */
  const geo = machineGeometry(screen.vw, activePage.settings.fontSize);
  const { typeSize, machineW, cols, overhang, wide } = geo;
  const lineH = typeSize * 1.12;
  /** Blank paper between the sheet's top edge and the roller horizon. */
  const curlMargin = Math.round(lineH * 1.5);
  const curlR = Math.round(lineH * 5);
  const layout = useMemo(() => {
    const { vh, fullH } = screen;
    const maxRod = vh - TOOLBAR_H - TOOLBAR_GAP - 92;
    // Phone: the rod sits just under mid-screen like the app (the keyboard
    // covers the rest). Big screens have no keyboard, so the rod rides lower
    // and more of the sheet is visible above it.
    const ratio = wide ? 0.6 : 0.47;
    const rodY = Math.round(
      Math.max(HEADER_H + 150, Math.min(focused ? fullH * ratio : vh * ratio, maxRod))
    );
    const platenBottom = rodY - PILL_H / 2 - STRIKER_H;
    // The sheet rolls down to leave a strip of desk under the header — never
    // more than ~90px, so big screens stay mostly paper.
    const paperTop = focused
      ? Math.round(
          Math.max(HEADER_H + 8, Math.min(rodY - fullH * 0.28 - curlMargin, HEADER_H + 90))
        )
      : UNFOCUSED_PAPER_TOP;
    return { rodY, platenBottom, paperTop };
  }, [screen, focused, curlMargin, wide]);

  const headX = caret.x >= 0 ? caret.x : machineW / 2;
  const keyboardUp = screen.fullH - screen.vh > 120;

  /* ——————————————— paper top tween ——————————————— */
  const paperAnim = useRef({ cur: UNFOCUSED_PAPER_TOP, raf: 0 });
  const edgeFor = useCallback(
    (v: number) => Math.max(4, v + curlMargin - HEADER_H),
    [curlMargin]
  );
  const applyPaperTop = useCallback(
    (v: number) => {
      paperAnim.current.cur = v;
      workspaceRef.current?.style.setProperty('--paper-top', `${v.toFixed(1)}px`);
      platenRef.current?.setEdge(edgeFor(v));
    },
    [edgeFor]
  );

  useLayoutEffect(() => {
    const anim = paperAnim.current;
    const from = anim.cur;
    const to = layout.paperTop;
    if (Math.abs(from - to) < 0.5) {
      applyPaperTop(to);
      return;
    }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      applyPaperTop(to);
      return;
    }
    cancelAnimationFrame(anim.raf);
    const dur = to > from ? 520 : 420;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const e = to > from ? easeOutBack(t) : 1 - Math.pow(1 - t, 3);
      applyPaperTop(from + (to - from) * e);
      if (t < 1) anim.raf = requestAnimationFrame(step);
    };
    anim.raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(anim.raf);
  }, [layout.paperTop, applyPaperTop]);

  /* ——————————————— lifecycle ——————————————— */
  useEffect(() => {
    recordSessionVisit();
    const t = timers.current;
    return () => Object.values(t).forEach((id) => window.clearTimeout(id));
  }, []);

  // A fresh sheet rolls up into the machine.
  useEffect(() => {
    if (sheetIn === 0) return;
    machineRef.current?.animate(
      [
        { transform: 'translate3d(0, 46px, 0)', opacity: 0.2 },
        { transform: 'translate3d(0, -4px, 0)', opacity: 1, offset: 0.7 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ],
      { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }, [sheetIn]);

  useEffect(() => {
    if (!gliding) return;
    const id = window.setTimeout(() => setGliding(false), PAGE_SLIDE_MS + 640);
    return () => window.clearTimeout(id);
  }, [gliding]);

  const later = useCallback((name: string, fn: () => void, ms: number) => {
    if (timers.current[name]) window.clearTimeout(timers.current[name]);
    timers.current[name] = window.setTimeout(fn, ms);
  }, []);

  const showToast = useCallback(
    (msg: string) => {
      setToast(msg);
      later('toast', () => setToast(null), 3200);
    },
    [later]
  );


  /* ——————————————— typing physics ——————————————— */
  const audioTrigger = audio.trigger;
  const triggerPhysics = physics.triggerPhysics;

  const onTypingActivity = useCallback(
    (kind: TypingKind) => {
      if (kind === 'bell') {
        audioTrigger('bell');
        setBellTick((n) => n + 1);
        return;
      }
      if (kind === 'ratchet') {
        audioTrigger('return');
        triggerPhysics('ratchet');
        return;
      }
      audioTrigger(kind);
      triggerPhysics(kind);
      const now = performance.now();
      const times = keyTimesRef.current.filter((t) => now - t < 1600);
      times.push(now);
      keyTimesRef.current = times;
      if (times.length >= 6) {
        setSpeedy(true);
        later('speedy', () => setSpeedy(false), 700);
      }
    },
    [audioTrigger, triggerPhysics, later]
  );

  const onCaretMove = useCallback(
    (c: PlatenCaret) => {
      setCaret(c);
      if (c.isReturn) {
        setReturning(true);
        later('return', () => setReturning(false), 300);
      }
    },
    [later]
  );

  const onJam = useCallback(() => {
    audioTrigger('jam');
    triggerPhysics('key');
    setJamShaking(false);
    requestAnimationFrame(() => setJamShaking(true));
    later('jam', () => setJamShaking(false), 280);
  }, [audioTrigger, triggerPhysics, later]);

  const onPasteTrim = useCallback(
    (n: number) => showToast(`Trimmed ${n.toLocaleString()} ${n === 1 ? 'character' : 'characters'} to fit the 3,000-character page.`),
    [showToast]
  );

  const onChangeText = useCallback(
    (next: string) => {
      if (!firstKey.current && next.length > 0) {
        firstKey.current = true;
        recordFirstKeystrokeLatency(Date.now() - mountedAt.current);
      }
      if (!fifty.current && countChars(next) >= 50) {
        fifty.current = true;
        recordSessionReached50Chars();
      }
      updateActiveText(next);
    },
    [updateActiveText]
  );

  /* ——————————————— actions ——————————————— */
  const focusSheet = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (document.activeElement !== el) {
      el.focus({ preventScroll: true });
      // Like rolling the carriage back to where you left off: caret at the end.
      const end = el.value.length;
      el.setSelectionRange(end, end);
    }
  }, []);

  // Typing anywhere starts the machine, even before the sheet has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlay) {
        setOverlay(null);
        return;
      }
      if (overlay || document.activeElement === textareaRef.current) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace') {
        focusSheet();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay, focusSheet]);

  const newSheet = useCallback(async () => {
    if (text.trim().length === 0) {
      focusSheet();
      return;
    }
    await createPage();
    setOverlay(null);
    setSheetIn((n) => n + 1);
    requestAnimationFrame(() => focusSheet());
  }, [createPage, focusSheet, text]);

  const insertPrompt = useCallback(
    async (prompt: string, mode: 'append' | 'new-page') => {
      if (mode === 'new-page') {
        await createPage({ text: `${prompt}\n\n` });
        setSheetIn((n) => n + 1);
      } else {
        const sep = text.length > 0 && !text.endsWith('\n') ? '\n\n' : '';
        const trimmed = trimToCap(`${text}${sep}${prompt}\n`, MAX_PAGE_CHARS);
        updateActiveText(trimmed.text);
        if (trimmed.trimmedCount > 0) onPasteTrim(trimmed.trimmedCount);
      }
      setOverlay(null);
      requestAnimationFrame(() => focusSheet());
    },
    [createPage, focusSheet, onPasteTrim, text, updateActiveText]
  );

  const goBack = useCallback(() => {
    textareaRef.current?.blur();
    if ((location.state as { fromBox?: boolean } | null)?.fromBox) navigate(-1);
    else navigate('/', { replace: true });
  }, [location.state, navigate]);

  const onAction = (action: MachineAction) => {
    switch (action) {
      case 'box':
        goBack();
        return;
      case 'new':
        void newSheet();
        return;
      case 'lamp':
        toggleTheme();
        return;
      default:
        setOverlay((prev) => (prev === action ? null : action));
    }
  };

  /* ——————————————— render ——————————————— */
  const empty = text.length === 0;
  const onDesk = focused && layout.paperTop > HEADER_H - 12;
  const paperHex = PAPER_HEX[activePage.settings.paperColor] ?? PAPER_HEX.cream;
  const pillTop = layout.rodY - PILL_H / 2;

  return (
    <div
      className={styles.root}
      style={{
        ['--machine-w' as string]: `${machineW}px`,
        ['--rod-overhang' as string]: `${overhang}px`,
        ['--curl-margin' as string]: `${curlMargin}px`,
        ['--curl-r' as string]: `${curlR}px`,
      }}
    >
      <div
        ref={workspaceRef}
        data-workspace=""
        className={[styles.workspace, wide ? styles.wide : '', focused ? styles.focused : '']
          .filter(Boolean)
          .join(' ')}
        style={{
          height: screen.vh,
          transform: screen.offsetTop ? `translate3d(0, ${screen.offsetTop}px, 0)` : undefined,
          ['--sheet-color' as string]: paperHex,
          ['--type-size' as string]: `${typeSize}px`,
        }}
        onPointerDown={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button, a, input, textarea, [role="dialog"]')) return;
          // Keep the keyboard up while tapping around the paper.
          if (e.pointerType === 'mouse') e.preventDefault();
        }}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button, a, input, textarea, [role="dialog"]')) return;
          const y = e.clientY - (workspaceRef.current?.getBoundingClientRect().top ?? 0);
          if (focused && y < paperAnim.current.cur) {
            textareaRef.current?.blur();
            return;
          }
          focusSheet();
        }}
      >
        <MachineHeader
          charCount={charCount}
          onDesk={onDesk}
          onBack={goBack}
          onShare={() => setOverlay((p) => (p === 'export' ? null : 'export'))}
        />

        <div ref={machineRef} className={styles.machine}>
          <Sheet paperColor={activePage.settings.paperColor} jamShaking={jamShaking} />

          {empty && (
            <button
              type="button"
              className={styles.firstLine}
              style={{ top: layout.platenBottom - lineH * 4.6 }}
              onClick={() => setOverlay('prompts')}
            >
              Need a first line?
            </button>
          )}

          <Platen
            key={activePage.id}
            ref={platenRef}
            text={text}
            ribbonColor={activePage.settings.ribbonColor}
            strictMode={activePage.settings.strictMode}
            top={HEADER_H}
            bottom={layout.platenBottom}
            initialEdge={edgeFor(paperAnim.current.cur)}
            cols={cols}
            curlRadius={curlR}
            selectionTarget={selectionTarget}
            flowerHost={flowerHost}
            onChangeText={onChangeText}
            onTypingActivity={onTypingActivity}
            onJam={onJam}
            onPasteTrim={onPasteTrim}
            onCaretMove={onCaretMove}
            onFocusChange={setFocused}
            textareaRef={textareaRef}
          />

          <FeedBlur top={layout.rodY + 3} />

          <Lamp
            on={lampOn}
            apexX={headX}
            apexY={pillTop - 1}
            returning={returning}
            gliding={gliding}
          />

          <div
            ref={setFlowerHost}
            className={styles.flowerHost}
            style={{ top: HEADER_H, height: Math.max(0, layout.platenBottom - HEADER_H + lineH) }}
          />

          {isFull && (
            <div className={styles.jamBanner} role="status" style={{ top: layout.rodY + 34 }}>
              <span>Page full.</span>
              <button type="button" onClick={() => void newSheet()}>
                Feed a new sheet
              </button>
            </div>
          )}
        </div>

        <MachineToolbar
          lampOn={lampOn}
          active={overlay === 'prompts' || overlay === 'find' || overlay === 'style' ? overlay : null}
          dimmed={!focused}
          bottom={keyboardUp ? '8px' : `calc(${TOOLBAR_GAP}px + env(safe-area-inset-bottom))`}
          onAction={onAction}
        />
      </div>

      <div
        className={`${styles.rodHolder} ${phase === 'enter-push' || phase === 'enter-pop' ? `rodCounter-${phase.replace('-', '_')}` : ''}`}
        style={{ height: screen.vh, transform: screen.offsetTop ? `translate3d(0, ${screen.offsetTop}px, 0)` : undefined }}
      >
        <Rod
          y={layout.rodY}
          headX={headX}
          from={rodFrom.current}
          introDelayMs={PAGE_SLIDE_MS}
          strikeTick={physics.strikeTick}
          returning={returning}
          typing={physics.isTypingActive}
          speedy={speedy}
          bellTick={bellTick}
          lampOn={lampOn}
          jamShaking={jamShaking}
          hidden={phase === 'exit-push' || phase === 'exit-pop'}
        />
      </div>

      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          {toast}
        </div>
      )}

      {overlay === 'prompts' && (
        <PromptsDrawer
          hasExistingText={text.trim().length > 0}
          onInsertPrompt={(p, mode) => void insertPrompt(p, mode)}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'find' && (
        <FindBar
          pages={pages}
          activePage={activePage}
          onJumpToRange={(start, end) => setSelectionTarget({ start, end, seq: ++selSeq.current })}
          onSwitchToMatch={(id, start, end) =>
            void selectPage(id).then(() =>
              requestAnimationFrame(() => setSelectionTarget({ start, end, seq: ++selSeq.current }))
            )
          }
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'style' && (
        <StylePopover
          settings={activePage.settings}
          onChange={(patch) => updateActiveSettings(patch)}
          sound={{
            enabled: audio.enabled,
            volume: audio.volume,
            onToggle: (next) => void audio.setSoundEnabled(next),
            onVolume: audio.setVolume,
          }}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'export' && (
        <ExportModal
          page={activePage}
          theme={theme}
          onExportSuccess={(kind, outcome) => {
            recordExportCompleted();
            showToast(
              kind === 'txt'
                ? 'Downloaded .txt page.'
                : outcome === 'shared'
                  ? 'Page image ready to share.'
                  : 'Downloaded 1080×1350 PNG.'
            );
          }}
          onClose={() => setOverlay(null)}
        />
      )}
    </div>
  );
}
