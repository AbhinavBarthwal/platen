import { describe, expect, it } from 'vitest';
import { getCharJitter } from '../../src/lib/jitter';

describe('getCharJitter', () => {
  it('stays deterministic across repeated calls for the same character and index', () => {
    const first = getCharJitter('a', 12);
    const second = getCharJitter('a', 12);
    expect(first).toEqual(second);
  });

  it('keeps mechanical jitter, tilt, ribbon pressure, and occasional double-strike within readable bounds', () => {
    let seenDoubleStrike = false;
    let seenHeavyInk = false;
    let seenDryRibbon = false;

    for (let i = 0; i < 250; i++) {
      const ch = String.fromCharCode(33 + (i % 90));
      const j = getCharJitter(ch, i);
      expect(j.offsetX).toBeGreaterThanOrEqual(-0.4);
      expect(j.offsetX).toBeLessThanOrEqual(0.4);
      expect(j.offsetY).toBeGreaterThanOrEqual(-1.25);
      expect(j.offsetY).toBeLessThanOrEqual(1.25);
      expect(j.rotateDeg).toBeGreaterThanOrEqual(-1.1);
      expect(j.rotateDeg).toBeLessThanOrEqual(1.1);
      expect(j.opacity).toBeGreaterThanOrEqual(0.66);
      expect(j.opacity).toBeLessThanOrEqual(0.98);
      if (j.doubleStrike) seenDoubleStrike = true;
      if (j.heavyInk) seenHeavyInk = true;
      if (j.opacity < 0.77) seenDryRibbon = true;
    }

    expect(seenDoubleStrike).toBe(true);
    expect(seenHeavyInk).toBe(true);
    expect(seenDryRibbon).toBe(true);
  });

  it('returns neutral transform for whitespace, emoji, and non-Latin clusters', () => {
    const neutral = {
      offsetX: 0,
      offsetY: 0,
      rotateDeg: 0,
      opacity: 1,
      doubleStrike: false,
      heavyInk: false,
    };
    expect(getCharJitter(' ', 4)).toEqual(neutral);
    expect(getCharJitter('✍️', 4)).toEqual(neutral);
    expect(getCharJitter('日', 4)).toEqual(neutral);
    expect(getCharJitter('हिं', 4)).toEqual(neutral);
  });
});
