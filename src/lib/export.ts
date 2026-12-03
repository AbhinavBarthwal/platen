import { countChars, splitGraphemes } from './cap';
import { getCharJitter } from './jitter';
import { derivePageDisplayTitle } from './storage';
import type { Page, PaperColor, ThemeMode } from '../types/page';

export const EXPORT_PNG_WIDTH = 1080;
export const EXPORT_PNG_HEIGHT = 1350;

const PAPER_PALETTE: Record<
  PaperColor,
  { desk: string; card: string; border: string; ink: string; muted: string; red: string }
> = {
  cream: {
    desk: '#EFE8DF',
    card: '#F6EFE6',
    border: 'rgba(31, 26, 30, 0.14)',
    ink: '#1F1A1E',
    muted: '#5E545B',
    red: '#8F3420',
  },
  lilac: {
    desk: '#E3D5E1',
    card: '#E9D9E6',
    border: 'rgba(31, 26, 30, 0.14)',
    ink: '#1F1A1E',
    muted: '#5A4F57',
    red: '#8F3420',
  },
  grey: {
    desk: '#DCDAD6',
    card: '#E6E4E1',
    border: 'rgba(31, 26, 30, 0.14)',
    ink: '#1F1A1E',
    muted: '#575355',
    red: '#8F3420',
  },
  'ink-blue': {
    desk: '#D2DBE6',
    card: '#DCE4EE',
    border: 'rgba(31, 26, 30, 0.14)',
    ink: '#1F1A1E',
    muted: '#4E555E',
    red: '#8F3420',
  },
};

const NIGHT_EXPORT_PALETTE = {
  desk: '#120D14',
  card: '#19131C',
  border: 'rgba(255, 201, 138, 0.22)',
  ink: '#F4EDE4',
  muted: '#B0A3AE',
  red: '#FF9C84',
};

export function slugifyFilename(title: string, ext: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'platen-page'}.${ext}`;
}

/**
 * Pure line wrapper for Canvas 2D export so layout math is unit-testable.
 */
export function wrapTextForWidth(
  text: string,
  maxWidth: number,
  measureWidth: (segment: string) => number
): string[] {
  const paragraphs = (text || '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.length === 0) {
      lines.push('');
      continue;
    }

    const words = para.split(/(\s+)/);
    let currentLine = '';

    for (const part of words) {
      if (!part) continue;
      const candidate = currentLine + part;
      if (measureWidth(candidate) <= maxWidth || currentLine === '') {
        if (measureWidth(candidate) <= maxWidth) {
          currentLine = candidate;
        } else {
          // Word itself exceeds line width: break by grapheme safely.
          const graphemes = splitGraphemes(part);
          for (const g of graphemes) {
            if (currentLine && measureWidth(currentLine + g) > maxWidth) {
              lines.push(currentLine.trimEnd());
              currentLine = g;
            } else {
              currentLine += g;
            }
          }
        }
      } else {
        lines.push(currentLine.trimEnd());
        currentLine = part.trimStart();
      }
    }

    lines.push(currentLine.trimEnd());
  }

  return lines;
}

export interface ExportImageOptions {
  includeWatermark: boolean;
  matchNightTheme?: boolean;
  theme?: ThemeMode;
}

function drawRoundedTopRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topRadius: number,
  bottomRadius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + topRadius, y);
  ctx.lineTo(x + w - topRadius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + topRadius);
  ctx.lineTo(x + w, y + h - bottomRadius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - bottomRadius, y + h);
  ctx.lineTo(x + bottomRadius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bottomRadius);
  ctx.lineTo(x, y + topRadius);
  ctx.quadraticCurveTo(x, y, x + topRadius, y);
  ctx.closePath();
}

export async function renderPageToCanvas(
  page: Page,
  options: ExportImageOptions
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = EXPORT_PNG_WIDTH;
  canvas.height = EXPORT_PNG_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const useNight = Boolean(options.matchNightTheme && options.theme === 'night');
  const palette = useNight
    ? NIGHT_EXPORT_PALETTE
    : PAPER_PALETTE[page.settings.paperColor];

  // Outer backdrop
  ctx.fillStyle = palette.desk;
  ctx.fillRect(0, 0, EXPORT_PNG_WIDTH, EXPORT_PNG_HEIGHT);

  const marginX = 64;
  const marginY = 64;
  const cardW = EXPORT_PNG_WIDTH - marginX * 2;
  const cardH = EXPORT_PNG_HEIGHT - marginY * 2;

  // Soft paper elevation shadow
  ctx.save();
  ctx.shadowColor = useNight ? 'rgba(0, 0, 0, 0.65)' : 'rgba(31, 26, 30, 0.12)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  drawRoundedTopRect(ctx, marginX, marginY, cardW, cardH, 38, 12);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.restore();

  // Card border
  drawRoundedTopRect(ctx, marginX, marginY, cardW, cardH, 38, 12);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle deterministic paper grain dots clipped inside the card
  ctx.save();
  drawRoundedTopRect(ctx, marginX, marginY, cardW, cardH, 38, 12);
  ctx.clip();
  ctx.fillStyle = useNight
    ? 'rgba(255, 201, 138, 0.025)'
    : 'rgba(31, 26, 30, 0.022)';
  let seed = 1337;
  for (let i = 0; i < 900; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const gx = marginX + (seed % cardW);
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const gy = marginY + (seed % cardH);
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Night lamp ambient glow near bottom center if night theme is active
  if (useNight) {
    const glow = ctx.createRadialGradient(
      marginX + cardW * 0.5,
      marginY + cardH - 120,
      20,
      marginX + cardW * 0.5,
      marginY + cardH - 140,
      560
    );
    glow.addColorStop(0, 'rgba(255, 201, 138, 0.14)');
    glow.addColorStop(0.6, 'rgba(255, 201, 138, 0.04)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(marginX, marginY, cardW, cardH);
  }
  ctx.restore();

  // Choose largest typewriter font size that fits cleanly inside card text box
  const padX = 76;
  const padTop = 84;
  const padBottom = 112;
  const textAreaW = cardW - padX * 2;
  const textAreaH = cardH - padTop - padBottom;

  const fontCandidates = [32, 28, 25, 22, 19, 17];
  let chosenSize = 17;
  let wrappedLines: string[] = [];

  for (const size of fontCandidates) {
    ctx.font = `${size}px "Special Elite", "Courier New", monospace`;
    const candidateLines = wrapTextForWidth(page.text || ' ', textAreaW, (seg) =>
      ctx.measureText(seg).width
    );
    const lineHeight = size * 1.48;
    if (candidateLines.length * lineHeight <= textAreaH || size === 17) {
      chosenSize = size;
      wrappedLines = candidateLines;
      break;
    }
  }

  const lineHeight = chosenSize * 1.48;
  const inkColor =
    page.settings.ribbonColor === 'red' ? palette.red : palette.ink;
  ctx.font = `${chosenSize}px "Special Elite", "Courier New", monospace`;
  ctx.textBaseline = 'top';

  const startX = marginX + padX;
  const startY = marginY + padTop;
  let charIdx = 0;

  for (let row = 0; row < wrappedLines.length; row++) {
    const y = startY + row * lineHeight;
    if (y + lineHeight > marginY + cardH - padBottom + 6) break;

    const graphemes = splitGraphemes(wrappedLines[row]);
    let cursorX = startX;

    for (const g of graphemes) {
      const isStruck = g.includes('\u0336');
      const display = isStruck ? g.replace(/\u0336/g, '') : g;
      const jitter = getCharJitter(display, charIdx++);
      const advance = ctx.measureText(display).width;

      if (display && !/^\s+$/.test(display)) {
        ctx.save();
        ctx.globalAlpha = isStruck ? 0.72 : jitter.opacity;
        ctx.fillStyle = inkColor;
        const cx = cursorX + advance / 2 + jitter.offsetX;
        const cy = y + chosenSize * 0.55 + jitter.offsetY;
        ctx.translate(cx, cy);
        ctx.rotate((jitter.rotateDeg * Math.PI) / 180);

        if (!isStruck && jitter.doubleStrike) {
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.fillText(display, -advance / 2 + 1.4, -chosenSize * 0.55 + 0.8);
          ctx.restore();
        }
        if (!isStruck && jitter.heavyInk) {
          ctx.save();
          ctx.globalAlpha = 0.24;
          ctx.fillText(display, -advance / 2 + 0.4, -chosenSize * 0.55 + 0.3);
          ctx.restore();
        }

        ctx.fillText(display, -advance / 2, -chosenSize * 0.55);

        if (isStruck) {
          ctx.strokeStyle = inkColor;
          ctx.lineWidth = Math.max(1.5, chosenSize * 0.08);
          ctx.beginPath();
          ctx.moveTo(-advance / 2 - 1, -chosenSize * 0.05);
          ctx.lineTo(advance / 2 + 1, -chosenSize * 0.05);
          ctx.stroke();
        }
        ctx.restore();
      }
      cursorX += advance;
    }
  }

  // Footer metadata + optional Platen watermark
  const footerY = marginY + cardH - 58;
  const chars = countChars(page.text);
  const dateStr = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(page.updatedAt));

  ctx.save();
  ctx.fillStyle = palette.muted;
  ctx.font = '20px "Inter", -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${dateStr}  ·  ${chars.toLocaleString()} / 3,000`,
    startX,
    footerY
  );

  if (options.includeWatermark) {
    ctx.font = '24px "Special Elite", "Courier New", monospace';
    ctx.fillStyle = palette.ink;
    ctx.globalAlpha = 0.78;
    const wm = 'Platen';
    const wmWidth = ctx.measureText(wm).width;
    ctx.fillText(wm, marginX + cardW - padX - wmWidth, footerY);
  }
  ctx.restore();

  return canvas;
}

export async function canvasToPngBlob(
  canvas: HTMLCanvasElement
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('PNG encoding failed'));
      }
    }, 'image/png');
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportPageAsTxt(page: Page): void {
  const title = derivePageDisplayTitle(page);
  const filename = slugifyFilename(title, 'txt');
  const blob = new Blob([page.text], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, filename);
}

export async function shareOrDownloadPng(
  page: Page,
  options: ExportImageOptions
): Promise<'shared' | 'downloaded'> {
  const canvas = await renderPageToCanvas(page, options);
  const blob = await canvasToPngBlob(canvas);
  const title = derivePageDisplayTitle(page);
  const filename = slugifyFilename(title, 'png');
  const file = new File([blob], filename, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
      /* Fall back cleanly to direct file download. */
    }
  }

  triggerBlobDownload(blob, filename);
  return 'downloaded';
}
