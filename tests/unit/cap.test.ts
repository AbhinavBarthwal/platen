import { describe, expect, it } from 'vitest';
import { applyPasteWithCap, countChars, trimToCap } from '../../src/lib/cap';
import { MAX_PAGE_CHARS } from '../../src/types/page';

describe('cap utilities', () => {
  it('counts ASCII, ZWJ emojis, and non-Latin graphemes cleanly', () => {
    expect(countChars('')).toBe(0);
    expect(countChars('hello')).toBe(5);
    expect(countChars('👨‍👩‍👧‍👦')).toBe(1);
    expect(countChars('हिंदी')).toBe(2);
    expect(countChars('日本語')).toBe(3);
  });

  it('trims text safely at grapheme boundaries without splitting emojis', () => {
    const input = 'a'.repeat(2999) + '👨‍👩‍👧‍👦' + 'xyz';
    const result = trimToCap(input, MAX_PAGE_CHARS);

    expect(result.charCount).toBe(3000);
    expect(result.trimmedCount).toBe(3);
    expect(result.atCap).toBe(true);
    expect(result.text.endsWith('👨‍👩‍👧‍👦')).toBe(true);
  });

  it('handles paste trimming mid-document and reports trimmed count', () => {
    const current = 'a'.repeat(2950);
    const pasted = 'b'.repeat(120);
    const result = applyPasteWithCap(current, pasted, 2950, 2950, MAX_PAGE_CHARS);

    expect(result.charCount).toBe(3000);
    expect(result.trimmedCount).toBe(70);
    expect(result.jammed).toBe(false);
    expect(result.nextCaretIndex).toBe(3000);
    expect(result.text.slice(2950)).toBe('b'.repeat(50));
  });

  it('jams when pasting into an already full page', () => {
    const current = 'a'.repeat(3000);
    const result = applyPasteWithCap(current, 'hello', 3000, 3000, MAX_PAGE_CHARS);

    expect(result.jammed).toBe(true);
    expect(result.text).toBe(current);
    expect(result.trimmedCount).toBe(5);
  });
});
