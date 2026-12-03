import { describe, expect, it, vi } from 'vitest';
import {
  EXPORT_PNG_HEIGHT,
  EXPORT_PNG_WIDTH,
  renderPageToCanvas,
  slugifyFilename,
  wrapTextForWidth,
} from '../../src/lib/export';
import { createPageRecord } from '../../src/lib/storage';

describe('export utilities', () => {
  it('slugifies filenames safely with fallback', () => {
    expect(slugifyFilename('Morning Coffee & Notes!', 'png')).toBe(
      'morning-coffee-notes.png'
    );
    expect(slugifyFilename('   ', 'txt')).toBe('platen-page.txt');
  });

  it('wraps paragraphs and long unspaced tokens cleanly', () => {
    const measure = (s: string) => s.length * 10;
    const lines = wrapTextForWidth(
      'Hello world from Platen\n\nsupercalifragilistic',
      100,
      measure
    );
    expect(lines).toEqual([
      'Hello',
      'world from',
      'Platen',
      '',
      'supercalif',
      'ragilistic',
    ]);
  });

  it('renders a 1080x1350 canvas with paper palette and watermark', async () => {
    const calls: string[] = [];
    const alphaStack: number[] = [];
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetY: 0,
      globalAlpha: 1,
      font: '',
      textBaseline: 'top',
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      clip: vi.fn(),
      save: vi.fn(() => {
        alphaStack.push(mockCtx.globalAlpha);
      }),
      restore: vi.fn(() => {
        const prev = alphaStack.pop();
        if (prev !== undefined) mockCtx.globalAlpha = prev;
      }),
      translate: vi.fn(),
      rotate: vi.fn(),
      measureText: vi.fn((s: string) => ({ width: s.length * 14 })),
      fillText: vi.fn((t: string) => {
        if (mockCtx.globalAlpha >= 0.5) {
          calls.push(t);
        }
      }),
      createRadialGradient: vi.fn(() => ({
        addColorStop: vi.fn(),
      })),
    };

    const origCreate = document.createElement.bind(document);
    const spy = vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      if (tag === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => mockCtx,
        } as unknown as HTMLCanvasElement;
      }
      return origCreate(tag);
    });

    const page = createPageRecord({
      title: 'Test card',
      text: 'Hello Platen',
      settings: { paperColor: 'lilac', ribbonColor: 'red' },
    });

    const canvas = await renderPageToCanvas(page, {
      includeWatermark: true,
      theme: 'day',
    });

    expect(canvas.width).toBe(EXPORT_PNG_WIDTH);
    expect(canvas.height).toBe(EXPORT_PNG_HEIGHT);
    expect(calls).toContain('Platen');
    expect(calls.join('')).toContain('HelloPlaten');

    spy.mockRestore();
  });
});
