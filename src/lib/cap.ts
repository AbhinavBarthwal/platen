import { MAX_PAGE_CHARS } from '../types/page';

const graphemeSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

/**
 * Splits a string into user-perceived grapheme clusters so emoji ZWJ sequences,
 * combining marks, and non-Latin scripts are never broken mid-character.
 */
export function splitGraphemes(text: string): string[] {
  if (!text) return [];
  if (graphemeSegmenter) {
    const out: string[] = [];
    for (const seg of graphemeSegmenter.segment(text)) {
      out.push(seg.segment);
    }
    return out;
  }
  return Array.from(text);
}

export function countChars(text: string): number {
  if (!text) return 0;
  // Fast path for pure ASCII (no surrogates or combining marks).
  if (/^[\x00-\x7F]*$/.test(text)) {
    return text.length;
  }
  return splitGraphemes(text).length;
}

export interface TrimResult {
  text: string;
  charCount: number;
  trimmedCount: number;
  atCap: boolean;
}

/**
 * Safely truncates text to maxChars without splitting surrogate pairs or
 * combining grapheme clusters.
 */
export function trimToCap(
  input: string,
  maxChars: number = MAX_PAGE_CHARS
): TrimResult {
  const normalized = input.replace(/\r\n?/g, '\n');
  const total = countChars(normalized);

  if (total <= maxChars) {
    return {
      text: normalized,
      charCount: total,
      trimmedCount: 0,
      atCap: total === maxChars,
    };
  }

  const graphemes = splitGraphemes(normalized);
  const kept = graphemes.slice(0, maxChars).join('');
  return {
    text: kept,
    charCount: maxChars,
    trimmedCount: total - maxChars,
    atCap: true,
  };
}

export interface PasteResult extends TrimResult {
  nextCaretIndex: number;
  jammed: boolean;
}

/**
 * Inserts pasted text into current value at [selectionStart, selectionEnd],
 * trimming excess characters cleanly to remain within maxChars.
 */
export function applyPasteWithCap(
  currentText: string,
  pastedRaw: string,
  selectionStart: number,
  selectionEnd: number,
  maxChars: number = MAX_PAGE_CHARS
): PasteResult {
  const pasted = pastedRaw.replace(/\r\n?/g, '\n');
  const before = currentText.slice(0, selectionStart);
  const after = currentText.slice(selectionEnd);
  const remainingBudget = Math.max(0, maxChars - countChars(before + after));

  const pastedGraphemes = splitGraphemes(pasted);
  if (remainingBudget === 0 && pastedGraphemes.length > 0) {
    return {
      text: currentText,
      charCount: countChars(currentText),
      trimmedCount: pastedGraphemes.length,
      atCap: true,
      nextCaretIndex: selectionStart,
      jammed: true,
    };
  }

  const allowedPaste = pastedGraphemes.slice(0, remainingBudget).join('');
  const trimmedCount = Math.max(0, pastedGraphemes.length - remainingBudget);
  const nextText = before + allowedPaste + after;

  return {
    text: nextText,
    charCount: countChars(nextText),
    trimmedCount,
    atCap: countChars(nextText) >= maxChars,
    nextCaretIndex: before.length + allowedPaste.length,
    jammed: false,
  };
}
