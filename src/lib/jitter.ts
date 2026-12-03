export interface CharJitter {
  offsetX: number;
  offsetY: number;
  rotateDeg: number;
  opacity: number;
  doubleStrike: boolean;
  heavyInk: boolean;
}

const NEUTRAL_JITTER: CharJitter = {
  offsetX: 0,
  offsetY: 0,
  rotateDeg: 0,
  opacity: 1,
  doubleStrike: false,
  heavyInk: false,
};

/**
 * FNV-1a style 32-bit hash returning deterministic [0, 1) floats.
 */
function hashSeed(index: number, codePoint: number, salt: number): number {
  let h = 2166136261 ^ salt;
  h = Math.imul(h ^ index, 16777619);
  h = Math.imul(h ^ codePoint, 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Checks whether a grapheme is a single visible typewriter glyph suitable for
 * mechanical hammer variance (excludes whitespace, emoji, and complex ligatures).
 */
function isJitterEligible(grapheme: string): boolean {
  if (!grapheme || /\s/.test(grapheme)) return false;
  const points = Array.from(grapheme);
  if (points.length !== 1) return false;
  const cp = points[0].codePointAt(0) ?? 0;
  return cp >= 0x21 && cp <= 0x024f;
}

/**
 * Deterministic seeded typewriter imperfections:
 * - horizontal escapement wobble (±0.4px)
 * - vertical keybar bounce (±0.85px, plus subtle sticky-Shift drift on capitals)
 * - hammer tilt (±1.1deg)
 * - cloth ribbon ink variation (dry light hits 0.66..0.76, normal, heavy bleed 0.98)
 * - rare ~5% double-strike bounce ghost
 */
export function getCharJitter(grapheme: string, index: number): CharJitter {
  if (!isJitterEligible(grapheme)) {
    return NEUTRAL_JITTER;
  }

  const cp = grapheme.codePointAt(0) ?? 0;
  const isUpper = cp >= 0x41 && cp <= 0x5a;

  const rX = hashSeed(index, cp, 7);
  const rY = hashSeed(index, cp, 11);
  const rRot = hashSeed(index, cp, 37);
  const rInk = hashSeed(index, cp, 73);
  const rQuirk = hashSeed(index, cp, 131);

  const offsetX = Number(((rX - 0.5) * 0.8).toFixed(2)); // [-0.40, +0.40]
  const shiftDrift = isUpper ? (rY < 0.5 ? -0.45 : 0.4) : 0;
  const offsetY = Number(
    Math.max(-1.25, Math.min(1.25, (rY - 0.5) * 1.7 + shiftDrift)).toFixed(2)
  );
  const rotateDeg = Number(((rRot - 0.5) * 2.2).toFixed(2)); // [-1.10, +1.10]

  // Dry ribbon strike (~11%), heavy smudge (~10%), normal ink (~79%)
  let opacity: number;
  let heavyInk = false;
  if (rInk < 0.11) {
    opacity = Number((0.66 + (rInk / 0.11) * 0.1).toFixed(2)); // 0.66..0.76
  } else if (rInk > 0.9) {
    opacity = 0.98;
    heavyInk = true;
  } else {
    opacity = Number((0.83 + rInk * 0.14).toFixed(2)); // 0.84..0.96
  }

  // ~5% chance of faint hammer-bounce double-impression shadow
  const doubleStrike = rQuirk > 0.95;

  return {
    offsetX,
    offsetY,
    rotateDeg,
    opacity,
    doubleStrike,
    heavyInk,
  };
}
