import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  applyPasteWithCap,
  countChars,
  splitGraphemes,
  trimToCap,
} from '../../lib/cap';
import {
  MAX_PAGE_CHARS,
  type FontSize,
  type RibbonColor,
} from '../../types/page';
import { MirroredText } from './MirroredText';
import styles from './TypewriterEditor.module.css';

export interface CaretPosition {
  xPercent: number;
  xPx: number;
  yPx: number;
  isReturn: boolean;
}

interface CorrectionGhost {
  id: number;
  x: number;
  y: number;
}

interface TypewriterEditorProps {
  text: string;
  fontSize: FontSize;
  ribbonColor: RibbonColor;
  strictMode: boolean;
  maxChars?: number;
  selectionTarget?: { start: number; end: number; seq: number } | null;
  onChangeText: (nextText: string) => void;
  onTypingActivity?: (kind: 'key' | 'space' | 'return' | 'ratchet') => void;
  onJam?: () => void;
  onPasteTrim?: (trimmedCount: number) => void;
  onCaretMove?: (pos: CaretPosition) => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function TypewriterEditor({
  text,
  fontSize,
  ribbonColor,
  strictMode,
  maxChars = MAX_PAGE_CHARS,
  selectionTarget = null,
  onChangeText,
  onTypingActivity,
  onJam,
  onPasteTrim,
  onCaretMove,
  textareaRef: externalRef,
}: TypewriterEditorProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef ?? internalRef;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);
  const caretMarkerRef = useRef<HTMLSpanElement | null>(null);

  const [caretIndex, setCaretIndex] = useState<number>(text.length);
  const [stampedUtf16Index, setStampedUtf16Index] = useState<number | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [ghosts, setGhosts] = useState<CorrectionGhost[]>([]);

  const prevXPercentRef = useRef<number>(8);
  const lastEmittedPosRef = useRef<string>('');
  const prevLineCountRef = useRef<number>(text.split('\n').length);
  const ghostIdRef = useRef<number>(0);
  const stampTimerRef = useRef<number | null>(null);
  const onCaretMoveRef = useRef(onCaretMove);
  const onTypingActivityRef = useRef(onTypingActivity);
  onCaretMoveRef.current = onCaretMove;
  onTypingActivityRef.current = onTypingActivity;

  const sizeClass =
    fontSize === 'S'
      ? styles.sizeS
      : fontSize === 'L'
        ? styles.sizeL
        : styles.sizeM;

  const spawnCorrectionGhost = useCallback(() => {
    const marker = caretMarkerRef.current;
    const stack = stackRef.current;
    if (!marker || !stack) return;

    const markerRect = marker.getBoundingClientRect();
    const stackRect = stack.getBoundingClientRect();
    const id = ++ghostIdRef.current;
    const x = Math.max(0, markerRect.left - stackRect.left);
    const y = Math.max(0, markerRect.top - stackRect.top);

    setGhosts((prev) => [...prev.slice(-4), { id, x, y }]);
    window.setTimeout(() => {
      setGhosts((prev) => prev.filter((item) => item.id !== id));
    }, 250);
  }, []);

  const syncCaretFromTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    setCaretIndex(el.selectionStart ?? text.length);
  }, [textareaRef, text.length]);

  const syncCaretAndScroll = useCallback(() => {
    const marker = caretMarkerRef.current;
    const scrollBox = scrollRef.current;
    if (!marker || !scrollBox) return;

    const markerRect = marker.getBoundingClientRect();
    const sheetEl = scrollBox.closest('[data-paper]');
    const refRect = sheetEl
      ? sheetEl.getBoundingClientRect()
      : scrollBox.getBoundingClientRect();
    const boxRect = scrollBox.getBoundingClientRect();
    if (refRect.width <= 0) return;

    const rawPercent = ((markerRect.left - refRect.left) / refRect.width) * 100;
    const xPercent = Math.min(96, Math.max(4, rawPercent));
    const isReturn = prevXPercentRef.current - xPercent > 14;
    prevXPercentRef.current = xPercent;

    const xPx = markerRect.left - refRect.left;
    const yPx = markerRect.top - refRect.top;
    const signature = `${xPercent.toFixed(2)}:${xPx.toFixed(1)}:${yPx.toFixed(1)}:${isReturn}`;
    if (signature !== lastEmittedPosRef.current) {
      lastEmittedPosRef.current = signature;
      onCaretMoveRef.current?.({
        xPercent,
        xPx,
        yPx,
        isReturn,
      });
    }

    // Keep the active line comfortably visible right above the carriage rod.
    const bottomThreshold = boxRect.bottom - 10;
    const topThreshold = boxRect.top + 24;
    if (markerRect.bottom > bottomThreshold) {
      const prevTop = scrollBox.scrollTop;
      scrollBox.scrollTop += markerRect.bottom - bottomThreshold;
      if (scrollBox.scrollTop - prevTop >= 6) {
        onTypingActivityRef.current?.('ratchet');
      }
    } else if (markerRect.top < topThreshold) {
      scrollBox.scrollTop -= topThreshold - markerRect.top;
    }
  }, []);

  useLayoutEffect(() => {
    syncCaretAndScroll();
  }, [text, caretIndex, fontSize, syncCaretAndScroll]);

  useEffect(() => {
    const scrollBox = scrollRef.current;
    if (!scrollBox || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      syncCaretAndScroll();
    });
    observer.observe(scrollBox);
    return () => observer.disconnect();
  }, [syncCaretAndScroll]);

  const applyStrictBackspace = useCallback(
    (el: HTMLTextAreaElement) => {
      const pos = el.selectionStart ?? text.length;
      if (pos <= 0) return;

      const before = text.slice(0, pos);
      const after = text.slice(pos);
      const graphemes = splitGraphemes(before);

      // Walk backwards to find the nearest unstruck non-newline character.
      let targetIdx = graphemes.length - 1;
      while (
        targetIdx >= 0 &&
        (graphemes[targetIdx] === '\n' || graphemes[targetIdx].includes('\u0336'))
      ) {
        targetIdx -= 1;
      }

      if (targetIdx < 0) return;

      graphemes[targetIdx] = `${graphemes[targetIdx]}\u0336`;
      const nextBefore = graphemes.join('');
      const nextCaret = graphemes.slice(0, targetIdx).join('').length;
      const nextText = nextBefore + after;

      onChangeText(nextText);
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

    if (strictMode && (e.key === 'Backspace' || e.key === 'Delete')) {
      e.preventDefault();
      if (e.key === 'Backspace') {
        applyStrictBackspace(el);
      }
      return;
    }

    const isPrintable =
      e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
    const isEnter = e.key === 'Enter';
    const hasSelection = (el.selectionEnd ?? 0) > (el.selectionStart ?? 0);

    if ((isPrintable || isEnter) && !hasSelection && countChars(text) >= maxChars) {
      e.preventDefault();
      onJam?.();
    }
  };

  const handleBeforeInput = (e: FormEvent<HTMLTextAreaElement>) => {
    const nativeEvent = e.nativeEvent as InputEvent;
    const inputType = nativeEvent.inputType ?? '';

    if (
      strictMode &&
      (inputType.startsWith('delete') || inputType === 'historyUndo')
    ) {
      e.preventDefault();
      if (inputType === 'deleteContentBackward') {
        applyStrictBackspace(e.currentTarget);
      }
      return;
    }

    if (inputType.startsWith('insert') && !isComposing) {
      const el = e.currentTarget;
      const hasSelection = (el.selectionEnd ?? 0) > (el.selectionStart ?? 0);
      if (!hasSelection && countChars(text) >= maxChars) {
        e.preventDefault();
        onJam?.();
      }
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const pastedRaw = e.clipboardData.getData('text/plain');
    if (!pastedRaw) return;

    const selStart = el.selectionStart ?? text.length;
    const selEnd = el.selectionEnd ?? selStart;
    const result = applyPasteWithCap(text, pastedRaw, selStart, selEnd, maxChars);

    if (result.jammed) {
      onJam?.();
      return;
    }

    onChangeText(result.text);
    setCaretIndex(result.nextCaretIndex);

    if (result.trimmedCount > 0) {
      onPasteTrim?.(result.trimmedCount);
    }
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
    const rawValue = el.value;
    const prevCount = countChars(text);
    const nextCount = countChars(rawValue);

    if (strictMode && nextCount < prevCount) {
      // Defensive guard if a browser bypassed beforeinput during deletion.
      applyStrictBackspace(el);
      return;
    }

    if (nextCount > maxChars) {
      const trimmed = trimToCap(rawValue, maxChars);
      onChangeText(trimmed.text);
      const safeCaret = Math.min(
        el.selectionStart ?? trimmed.text.length,
        trimmed.text.length
      );
      setCaretIndex(safeCaret);
      if (trimmed.trimmedCount > 0) {
        onJam?.();
      }
      return;
    }

    const deletedChars = prevCount - nextCount;
    if (deletedChars > 0 && !strictMode) {
      spawnCorrectionGhost();
    }

    const nextLines = rawValue.split('\n').length;
    if (nextLines > prevLineCountRef.current) {
      onTypingActivity?.('return');
    } else if (rawValue.length > text.length && rawValue.endsWith(' ')) {
      onTypingActivity?.('space');
    } else {
      onTypingActivity?.('key');
    }
    prevLineCountRef.current = nextLines;

    const nextCaret = el.selectionStart ?? rawValue.length;
    if (rawValue.length > text.length && nextCaret > 0) {
      setStampedUtf16Index(nextCaret - 1);
      if (stampTimerRef.current !== null) {
        window.clearTimeout(stampTimerRef.current);
      }
      stampTimerRef.current = window.setTimeout(() => {
        setStampedUtf16Index(null);
      }, 90);
    }

    onChangeText(rawValue);
    setCaretIndex(nextCaret);
  };

  useEffect(() => {
    return () => {
      if (stampTimerRef.current !== null) {
        window.clearTimeout(stampTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Keep caretIndex synced if text was cleared or replaced externally (e.g. New page).
    if (caretIndex > text.length) {
      setCaretIndex(text.length);
    }
  }, [caretIndex, text.length]);

  useEffect(() => {
    if (!selectionTarget) return;
    const el = textareaRef.current;
    if (!el) return;
    const safeStart = Math.min(selectionTarget.start, text.length);
    const safeEnd = Math.min(selectionTarget.end, text.length);
    el.focus();
    el.setSelectionRange(safeStart, safeEnd);
    setCaretIndex(safeEnd);
  }, [selectionTarget, text.length, textareaRef]);

  const showEmptyPlaceholder = text.length === 0 && !isComposing;

  return (
    <div
      ref={scrollRef}
      className={styles.editorViewport}
      onClick={() => textareaRef.current?.focus()}
    >
      <div className={styles.paperSpacer}>
        {showEmptyPlaceholder && (
          <p className={styles.emptyPrompt} aria-hidden="true">
            Need a first line?
          </p>
        )}
      </div>

      <div ref={stackRef} className={styles.editorLayerStack}>
        <div className={styles.mirrorCell}>
          <MirroredText
            text={text}
            caretIndex={caretIndex}
            stampedUtf16Index={stampedUtf16Index}
            isFocused={isFocused}
            fontSize={fontSize}
            ribbonColor={ribbonColor}
            caretRef={caretMarkerRef}
          />
        </div>

        <textarea
          ref={textareaRef}
          className={[styles.textareaCell, sizeClass].join(' ')}
          value={text}
          aria-label="Typewriter sheet editor"
          placeholder=""
          spellCheck={false}
          autoCapitalize="sentences"
          autoComplete="off"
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
          }}
          onBlur={() => setIsFocused(false)}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => {
            setIsComposing(false);
            syncCaretFromTextarea();
          }}
        />

        {ghosts.length > 0 && (
          <div className={styles.correctionLayer} aria-hidden="true">
            {ghosts.map((g) => (
              <span
                key={g.id}
                data-testid="correction-mark"
                className={styles.correctionMark}
                style={{ left: `${g.x}px`, top: `${g.y}px` }}
              >
                xxx
              </span>
            ))}
          </div>
        )}

        {showEmptyPlaceholder && (
          <p
            className={[styles.emptyStartOverlay, sizeClass].join(' ')}
            aria-hidden="true"
          >
            Begin here.
          </p>
        )}
      </div>
    </div>
  );
}
