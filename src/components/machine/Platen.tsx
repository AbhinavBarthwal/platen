import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { applyPasteWithCap, countChars, splitGraphemes, trimToCap } from '../../lib/cap';
import { MAX_PAGE_CHARS, type RibbonColor } from '../../types/page';
import { PlatenText } from './PlatenText';
import styles from './Platen.module.css';

export type TypingKind = 'key' | 'space' | 'return' | 'ratchet' | 'bell';

export interface PlatenCaret {
  /** Centre of the next character cell, px from the platen's left edge. */
  x: number;
  line: number;
  column: number;
  isReturn: boolean;
}

export interface PlatenHandle {
  /** Paper edge (px from the platen top). Text above it curls over the roller. */
  setEdge: (edgePx: number) => void;
  focus: () => void;
  blur: () => void;
}

interface PlatenProps {
  text: string;
  ribbonColor: RibbonColor;
  strictMode: boolean;
  cols?: number;
  maxChars?: number;
  top: number;
  bottom: number;
  initialEdge: number;
  /** Radius of the platen roller in px: how far down the curl reaches. */
  curlRadius?: number;
  selectionTarget?: { start: number; end: number; seq: number } | null;
  flowerHost?: HTMLDivElement | null;
  placeholder?: string;
  onChangeText: (next: string) => void;
  onTypingActivity?: (kind: TypingKind) => void;
  onJam?: () => void;
  onPasteTrim?: (trimmed: number) => void;
  onCaretMove?: (caret: PlatenCaret) => void;
  onFocusChange?: (focused: boolean) => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

interface LineInfo {
  top: number;
  h: number;
  els: HTMLElement[];
  cx: number[];
}

interface FlowerInfo {
  key: string;
  line: number;
  side: 'left' | 'right';
  el: HTMLDivElement;
}

const FLOWER_SVG = `
<svg viewBox="0 0 26 22" aria-hidden="true">
  <path class="${styles.stem}" d="M5 21.5C5.4 18 4.6 15.5 5 12.6"/>
  <path class="${styles.stem}" d="M13 21.5C12.6 17 13.4 12.5 13 8.2"/>
  <path class="${styles.stem}" d="M21 21.5C20.7 19 21.3 17 21 14.6"/>
  <path class="${styles.stem}" d="M13 17.2c1.4-.4 2.6-1.4 3.1-2.9M5 18.4c-1-.3-1.8-1-2.1-2"/>
  <g class="${styles.petals} ${styles.p1} ${styles.b1}">${petals(5, 10.4, 2.3, 1.45)}</g>
  <circle class="${styles.core} ${styles.b1}" cx="5" cy="10.4" r="0.95"/>
  <g class="${styles.petals} ${styles.p2} ${styles.b2}">${petals(13, 5.6, 2.6, 1.6)}</g>
  <circle class="${styles.core} ${styles.b2}" cx="13" cy="5.6" r="1.05"/>
  <g class="${styles.petals} ${styles.p3} ${styles.b3}">${petals(21, 12.4, 2.2, 1.4)}</g>
  <circle class="${styles.core} ${styles.b3}" cx="21" cy="12.4" r="0.9"/>
</svg>`;

function petals(cx: number, cy: number, d: number, r: number): string {
  let s = '';
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    s += `<circle cx="${(cx + Math.cos(a) * d).toFixed(2)}" cy="${(cy + Math.sin(a) * d).toFixed(2)}" r="${r}"/>`;
  }
  return s;
}

const SPRING_K = 820;
const SPRING_C = 46;

/**
 * The writing surface: a hidden textarea for input, a mirrored typewriter
 * rendering, and the physical behaviour of a platen — the active line is
 * held just above the typebar, the sheet feeds up with a spring on every new
 * line, and lines near the paper's top edge bend away over the roller.
 */
export const Platen = forwardRef<PlatenHandle, PlatenProps>(function Platen(
  {
    text,
    ribbonColor,
    strictMode,
    cols = 20,
    maxChars = MAX_PAGE_CHARS,
    top,
    bottom,
    initialEdge,
    curlRadius,
    selectionTarget = null,
    flowerHost = null,
    placeholder = 'Begin here.',
    onChangeText,
    onTypingActivity,
    onJam,
    onPasteTrim,
    onCaretMove,
    onFocusChange,
    textareaRef: externalRef,
  },
  ref
) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef ?? internalRef;
  const platenRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const spacerRef = useRef<HTMLDivElement | null>(null);
  const columnRef = useRef<HTMLDivElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);

  const [caretIndex, setCaretIndex] = useState(text.length);
  const [stampedIndex, setStampedIndex] = useState<number | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [typingBurst, setTypingBurst] = useState(false);

  const linesRef = useRef<LineInfo[]>([]);
  const lineHRef = useRef(19);
  const spacerHRef = useRef(0);
  const edgeRef = useRef(initialEdge);
  const feedRef = useRef({ x: 0, v: 0, raf: 0, last: 0 });
  const curledRef = useRef<Set<HTMLElement>>(new Set());
  const lastShiftRef = useRef('');
  const curlRadiusRef = useRef<number | undefined>(curlRadius);
  curlRadiusRef.current = curlRadius;
  const workspaceElRef = useRef<HTMLElement | null>(null);
  const flowersRef = useRef<Map<string, FlowerInfo>>(new Map());
  const knownBangsRef = useRef<Set<string> | null>(null);
  const caretStateRef = useRef({ line: -1, x: -1, column: -1, bellLine: -1 });
  const pendingInputRef = useRef<'none' | 'insert' | 'newline' | 'delete' | 'nav'>('none');
  const stampTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const prevLinesCountRef = useRef(text.split('\n').length);

  const cb = useRef({ onCaretMove, onTypingActivity, onFocusChange });
  cb.current = { onCaretMove, onTypingActivity, onFocusChange };

  /* ——————————————————— geometry & curl ——————————————————— */

  const positionFlowers = useCallback((base: number, tangent: number, R: number) => {
    const lines = linesRef.current;
    const lineH = lineHRef.current;
    const col = columnRef.current;
    if (!col) return;
    const colLeft = col.offsetLeft;
    const colW = col.offsetWidth;
    flowersRef.current.forEach((f) => {
      const line = lines[f.line];
      if (!line) {
        f.el.style.opacity = '0';
        return;
      }
      const fw = f.el.offsetWidth || lineH * 1.5;
      const fh = f.el.offsetHeight || lineH * 1.3;
      const x = f.side === 'right' ? colLeft + colW + lineH * 0.15 : colLeft - fw - lineH * 0.55;
      const bottomY = base + line.top + line.h * (f.side === 'left' ? 0.05 : 0.78);
      const yc = bottomY - fh / 2;
      let dy = 0;
      let sy = 1;
      let op = 1;
      const s = tangent - yc;
      if (s > 0) {
        const th = Math.min(s / R, Math.PI / 2);
        dy = s - R * Math.sin(th);
        sy = Math.cos(th);
        op = th >= Math.PI / 2 - 0.02 ? 0 : 0.35 + 0.65 * sy;
      }
      f.el.style.transform = `translate3d(${x.toFixed(1)}px, ${(yc - fh / 2 + dy).toFixed(1)}px, 0) scaleY(${sy.toFixed(3)})`;
      f.el.style.opacity = String(op);
    });
  }, []);

  const applyCurl = useCallback(() => {
    const sc = scrollRef.current;
    const col = columnRef.current;
    if (!sc || !col) return;
    const lineH = lineHRef.current;
    const R = curlRadiusRef.current ?? lineH * 5;
    const edge = edgeRef.current;
    const tangent = edge + R;
    const base = spacerHRef.current - sc.scrollTop + feedRef.current.x;
    const colCenter = col.offsetWidth / 2;
    const next = new Set<HTMLElement>();
    const limit = R * (Math.PI / 2) + lineH;

    for (const line of linesRef.current) {
      const yc = base + line.top + line.h / 2;
      if (yc >= tangent) break;
      const s = tangent - yc;
      if (s > limit) continue;
      const th = Math.min(s / R, Math.PI / 2);
      const dy = s - R * Math.sin(th);
      const sy = Math.cos(th);
      // Perspective: lines bending away also narrow toward the column centre.
      const sx = 1 - 0.2 * (1 - sy);
      const op = th >= Math.PI / 2 - 0.03 ? 0 : 0.22 + 0.78 * Math.pow(sy, 0.8);
      for (let i = 0; i < line.els.length; i += 1) {
        const el = line.els[i];
        const tx = (colCenter - line.cx[i]) * (1 - sx);
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${Math.max(0.001, sy).toFixed(4)})`;
        el.style.opacity = op.toFixed(3);
        next.add(el);
      }
    }
    curledRef.current.forEach((el) => {
      if (!next.has(el)) {
        el.style.transform = '';
        el.style.opacity = '';
      }
    });
    curledRef.current = next;
    positionFlowers(base, tangent, R);

    // Let the paper texture (fibres, specks, tractor holes) travel with the text.
    const shift = (feedRef.current.x - sc.scrollTop).toFixed(1);
    if (shift !== lastShiftRef.current) {
      lastShiftRef.current = shift;
      const ws = workspaceElRef.current ?? platenRef.current?.closest<HTMLElement>('[data-workspace]') ?? null;
      workspaceElRef.current = ws;
      ws?.style.setProperty('--paper-shift', `${shift}px`);
    }
  }, [positionFlowers]);

  const applyFeed = useCallback(() => {
    const col = columnRef.current;
    if (col) {
      const x = feedRef.current.x;
      col.style.transform = x === 0 ? '' : `translate3d(0, ${x.toFixed(2)}px, 0)`;
    }
    applyCurl();
  }, [applyCurl]);

  const kickFeed = useCallback(
    (delta: number) => {
      const f = feedRef.current;
      f.x += delta;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        f.x = 0;
        f.v = 0;
        applyFeed();
        return;
      }
      // Hold the old picture this very frame; the spring then slides it home.
      applyFeed();
      if (f.raf) return;
      f.last = performance.now();
      const step = (now: number) => {
        let dt = Math.min(0.05, (now - f.last) / 1000);
        f.last = now;
        while (dt > 0) {
          const h = Math.min(dt, 1 / 240);
          const a = -SPRING_K * f.x - SPRING_C * f.v;
          f.v += a * h;
          f.x += f.v * h;
          dt -= h;
        }
        if (Math.abs(f.x) < 0.08 && Math.abs(f.v) < 2) {
          f.x = 0;
          f.v = 0;
          f.raf = 0;
          applyFeed();
          return;
        }
        applyFeed();
        f.raf = requestAnimationFrame(step);
      };
      f.raf = requestAnimationFrame(step);
    },
    [applyFeed]
  );

  useEffect(() => {
    const f = feedRef.current;
    return () => {
      if (f.raf) cancelAnimationFrame(f.raf);
    };
  }, []);

  const measure = useCallback(() => {
    const mirror = mirrorRef.current;
    const sc = scrollRef.current;
    if (!mirror || !sc) return;
    const lh = parseFloat(getComputedStyle(mirror).lineHeight);
    if (Number.isFinite(lh) && lh > 0) lineHRef.current = lh;
    const lineH = lineHRef.current;
    const spacerH = Math.max(0, sc.clientHeight - lineH);
    spacerHRef.current = spacerH;
    if (spacerRef.current) spacerRef.current.style.height = `${spacerH}px`;

    const lines: LineInfo[] = [];
    const els = mirror.querySelectorAll<HTMLElement>('[data-c]');
    els.forEach((el) => {
      const t = el.offsetTop;
      const h = el.offsetHeight;
      const idx = Math.max(0, Math.floor((t + h * 0.5) / lineH));
      let line = lines[idx];
      if (!line) {
        line = { top: idx * lineH, h: lineH, els: [], cx: [] };
        lines[idx] = line;
      }
      line.els.push(el);
      line.cx.push(el.offsetLeft + el.offsetWidth / 2);
    });
    const total = Math.max(1, Math.round(mirror.offsetHeight / lineH), lines.length);
    for (let i = 0; i < total; i += 1) {
      if (!lines[i]) lines[i] = { top: i * lineH, h: lineH, els: [], cx: [] };
    }
    linesRef.current = lines;
  }, []);

  const syncFlowers = useCallback(
    (live: boolean) => {
      const mirror = mirrorRef.current;
      const host = flowerHost;
      if (!mirror) return;
      const lineH = lineHRef.current;
      const seen = new Set<string>();
      const bangs = mirror.querySelectorAll<HTMLElement>('[data-bang]');
      if (!knownBangsRef.current) {
        knownBangsRef.current = new Set(Array.from(bangs).map((b) => b.dataset.bang ?? ''));
      }
      bangs.forEach((b) => {
        const key = b.dataset.bang ?? '';
        const [nStr] = key.split(':');
        const n = Number(nStr);
        const cluster = b.closest<HTMLElement>('[data-c]');
        const anchor = cluster ?? b;
        const line = Math.max(0, Math.floor((anchor.offsetTop + anchor.offsetHeight * 0.5) / lineH));
        seen.add(key);
        if (!host) return;
        let f = flowersRef.current.get(key);
        if (!f) {
          const el = document.createElement('div');
          el.className = styles.flower;
          el.innerHTML = FLOWER_SVG;
          const isNew = live && !knownBangsRef.current?.has(key);
          if (isNew) el.classList.add(styles.grow);
          host.appendChild(el);
          f = { key, line, side: n % 2 === 0 ? 'right' : 'left', el };
          flowersRef.current.set(key, f);
        }
        f.line = line;
        f.side = n % 2 === 0 ? 'right' : 'left';
        knownBangsRef.current?.add(key);
      });
      flowersRef.current.forEach((f, key) => {
        if (!seen.has(key) || !host) {
          f.el.remove();
          flowersRef.current.delete(key);
        }
      });
    },
    [flowerHost]
  );

  useEffect(() => {
    const flowers = flowersRef.current;
    return () => {
      flowers.forEach((f) => f.el.remove());
      flowers.clear();
    };
  }, [flowerHost]);

  /** Align the caret's line with the typebar and report the carriage position. */
  const alignToCaret = useCallback(
    (animate: boolean) => {
      const sc = scrollRef.current;
      const caret = caretRef.current;
      const col = columnRef.current;
      if (!sc || !caret || !col) return;
      const lineH = lineHRef.current;
      const baseline = caret.offsetTop + caret.offsetHeight;
      const line = Math.max(0, Math.floor((baseline - 1) / lineH));
      const target = line * lineH;
      const prev = sc.scrollTop;
      if (Math.abs(target - prev) > 0.5) {
        sc.scrollTop = target;
        const delta = sc.scrollTop - prev;
        if (animate && Math.abs(delta) <= lineH * 4) kickFeed(delta);
      }

      const cell = lineH / 1.12 * 0.60009765625;
      const x = col.offsetLeft + caret.offsetLeft + cell / 2;
      const column = Math.round(caret.offsetLeft / cell);
      const st = caretStateRef.current;
      const isReturn = st.x >= 0 && st.x - x > cell * 3.5;
      if (line !== st.line || Math.abs(x - st.x) > 0.25) {
        const lineAdvanced = st.line >= 0 && line === st.line + 1;
        if (lineAdvanced && pendingInputRef.current === 'insert') {
          cb.current.onTypingActivity?.('ratchet');
        }
        if (
          pendingInputRef.current === 'insert' &&
          column >= cols - 4 &&
          st.bellLine !== line &&
          line === st.line
        ) {
          st.bellLine = line;
          cb.current.onTypingActivity?.('bell');
        }
        st.line = line;
        st.x = x;
        st.column = column;
        cb.current.onCaretMove?.({ x, line, column, isReturn });
      }
    },
    [cols, kickFeed]
  );

  useLayoutEffect(() => {
    measure();
    const input = pendingInputRef.current;
    syncFlowers(input === 'insert' || input === 'newline');
    alignToCaret(input !== 'none');
    applyCurl();
    pendingInputRef.current = 'none';
  });

  useEffect(() => {
    const sc = scrollRef.current;
    if (!sc || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      measure();
      alignToCaret(false);
      applyCurl();
    });
    ro.observe(sc);
    if (mirrorRef.current) ro.observe(mirrorRef.current);
    return () => ro.disconnect();
  }, [measure, alignToCaret, applyCurl]);

  useEffect(() => {
    // Re-measure once the typewriter face has loaded (metrics change).
    if (typeof document === 'undefined' || !document.fonts) return;
    let alive = true;
    void document.fonts.ready.then(() => {
      if (!alive) return;
      measure();
      alignToCaret(false);
      applyCurl();
    });
    return () => {
      alive = false;
    };
  }, [measure, alignToCaret, applyCurl]);

  useImperativeHandle(
    ref,
    () => ({
      setEdge: (edgePx: number) => {
        edgeRef.current = edgePx;
        const sc = scrollRef.current;
        if (sc) sc.style.clipPath = `inset(${Math.max(0, edgePx).toFixed(1)}px -40px 0 -40px)`;
        applyCurl();
      },
      focus: () => textareaRef.current?.focus({ preventScroll: true }),
      blur: () => textareaRef.current?.blur(),
    }),
    [applyCurl, textareaRef]
  );

  useLayoutEffect(() => {
    const sc = scrollRef.current;
    if (sc) sc.style.clipPath = `inset(${Math.max(0, edgeRef.current).toFixed(1)}px -40px 0 -40px)`;
  }, []);

  const onScroll = useCallback(() => {
    requestAnimationFrame(applyCurl);
  }, [applyCurl]);

  /* ——————————————————— input handling ——————————————————— */

  const syncCaretFromTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    setCaretIndex(el.selectionStart ?? text.length);
  }, [textareaRef, text.length]);

  const markBurst = useCallback(() => {
    setTypingBurst(true);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setTypingBurst(false), 650);
  }, []);

  const applyStrictBackspace = useCallback(
    (el: HTMLTextAreaElement) => {
      const pos = el.selectionStart ?? text.length;
      if (pos <= 0) return;
      const before = text.slice(0, pos);
      const after = text.slice(pos);
      const g = splitGraphemes(before);
      let t = g.length - 1;
      while (t >= 0 && (g[t] === '\n' || g[t].includes('̶'))) t -= 1;
      if (t < 0) return;
      g[t] = `${g[t]}̶`;
      const nextCaret = g.slice(0, t).join('').length;
      pendingInputRef.current = 'delete';
      onChangeText(g.join('') + after);
      setCaretIndex(nextCaret);
      onTypingActivity?.('key');
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = nextCaret;
          textareaRef.current.selectionEnd = nextCaret;
        }
      });
    },
    [onChangeText, onTypingActivity, text, textareaRef]
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.key === 'Escape') {
      el.blur();
      return;
    }
    if (strictMode && (e.key === 'Backspace' || e.key === 'Delete')) {
      e.preventDefault();
      if (e.key === 'Backspace') applyStrictBackspace(el);
      return;
    }
    const printable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
    const hasSel = (el.selectionEnd ?? 0) > (el.selectionStart ?? 0);
    if ((printable || e.key === 'Enter') && !hasSel && countChars(text) >= maxChars) {
      e.preventDefault();
      onJam?.();
    }
    if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End' || e.key.startsWith('Page')) {
      pendingInputRef.current = 'nav';
    }
  };

  const handleBeforeInput = (e: FormEvent<HTMLTextAreaElement>) => {
    const ne = e.nativeEvent as InputEvent;
    const type = ne.inputType ?? '';
    if (strictMode && (type.startsWith('delete') || type === 'historyUndo')) {
      e.preventDefault();
      if (type === 'deleteContentBackward') applyStrictBackspace(e.currentTarget);
      return;
    }
    if (type.startsWith('insert') && !isComposing) {
      const el = e.currentTarget;
      const hasSel = (el.selectionEnd ?? 0) > (el.selectionStart ?? 0);
      if (!hasSel && countChars(text) >= maxChars) {
        e.preventDefault();
        onJam?.();
      }
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const raw = e.clipboardData.getData('text/plain');
    if (!raw) return;
    const s = el.selectionStart ?? text.length;
    const en = el.selectionEnd ?? s;
    const result = applyPasteWithCap(text, raw, s, en, maxChars);
    if (result.jammed) {
      onJam?.();
      return;
    }
    pendingInputRef.current = 'insert';
    onChangeText(result.text);
    setCaretIndex(result.nextCaretIndex);
    if (result.trimmedCount > 0) onPasteTrim?.(result.trimmedCount);
    onTypingActivity?.('key');
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.selectionStart = result.nextCaretIndex;
        textareaRef.current.selectionEnd = result.nextCaretIndex;
      }
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const raw = el.value;
    const prevCount = countChars(text);
    const nextCount = countChars(raw);

    if (strictMode && nextCount < prevCount) {
      applyStrictBackspace(el);
      return;
    }
    if (nextCount > maxChars) {
      const trimmed = trimToCap(raw, maxChars);
      pendingInputRef.current = 'insert';
      onChangeText(trimmed.text);
      setCaretIndex(Math.min(el.selectionStart ?? trimmed.text.length, trimmed.text.length));
      if (trimmed.trimmedCount > 0) onJam?.();
      return;
    }

    const lines = raw.split('\n').length;
    const grew = raw.length > text.length;
    if (lines > prevLinesCountRef.current) {
      pendingInputRef.current = 'newline';
      onTypingActivity?.('return');
    } else if (grew && raw.endsWith(' ')) {
      pendingInputRef.current = 'insert';
      onTypingActivity?.('space');
    } else {
      pendingInputRef.current = grew ? 'insert' : 'delete';
      onTypingActivity?.('key');
    }
    prevLinesCountRef.current = lines;
    markBurst();

    const nextCaret = el.selectionStart ?? raw.length;
    if (grew && nextCaret > 0) {
      setStampedIndex(nextCaret - 1);
      if (stampTimerRef.current !== null) window.clearTimeout(stampTimerRef.current);
      stampTimerRef.current = window.setTimeout(() => setStampedIndex(null), 120);
    }
    onChangeText(raw);
    setCaretIndex(nextCaret);
  };

  useEffect(
    () => () => {
      if (stampTimerRef.current !== null) window.clearTimeout(stampTimerRef.current);
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    },
    []
  );

  useEffect(() => {
    if (caretIndex > text.length) setCaretIndex(text.length);
    prevLinesCountRef.current = text.split('\n').length;
  }, [caretIndex, text]);

  useEffect(() => {
    if (!selectionTarget) return;
    const el = textareaRef.current;
    if (!el) return;
    const s = Math.min(selectionTarget.start, text.length);
    const en = Math.min(selectionTarget.end, text.length);
    pendingInputRef.current = 'nav';
    el.focus({ preventScroll: true });
    el.setSelectionRange(s, en);
    setCaretIndex(en);
  }, [selectionTarget, text.length, textareaRef]);

  const empty = text.length === 0 && !isComposing;

  return (
    <div
      ref={platenRef}
      className={[styles.platen, typingBurst ? styles.typing : ''].join(' ')}
      style={{ top, height: Math.max(0, bottom - top), ['--cols' as string]: cols }}
    >
      <div ref={scrollRef} className={styles.viewport} onScroll={onScroll}>
        <div ref={spacerRef} className={styles.spacer} />
        <div ref={columnRef} className={styles.column}>
          <div className={styles.stack} onMouseDown={() => (pendingInputRef.current = 'nav')}>
            <PlatenText
              text={text}
              caretIndex={caretIndex}
              stampedIndex={stampedIndex}
              isFocused={isFocused}
              ribbonColor={ribbonColor}
              cols={cols}
              caretRef={caretRef}
              rootRef={mirrorRef}
            />
            <textarea
              ref={textareaRef}
              className={styles.input}
              value={text}
              aria-label="Typewriter sheet editor"
              spellCheck={false}
              autoCapitalize="sentences"
              autoComplete="off"
              autoCorrect="off"
              rows={1}
              onChange={handleChange}
              onBeforeInput={handleBeforeInput}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              onSelect={syncCaretFromTextarea}
              onKeyUp={syncCaretFromTextarea}
              onMouseUp={syncCaretFromTextarea}
              onFocus={() => {
                setIsFocused(true);
                syncCaretFromTextarea();
                cb.current.onFocusChange?.(true);
              }}
              onBlur={() => {
                setIsFocused(false);
                cb.current.onFocusChange?.(false);
              }}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={() => {
                setIsComposing(false);
                syncCaretFromTextarea();
              }}
            />
            {empty && (
              <p className={styles.placeholder} aria-hidden="true">
                {placeholder}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
