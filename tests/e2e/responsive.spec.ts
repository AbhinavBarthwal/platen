import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'split-narrow', width: 260, height: 480 },
  { name: 'fold-cover', width: 280, height: 653 },
  { name: 'mobile-se', width: 320, height: 568 },
  { name: 'mobile-8', width: 375, height: 667 },
  { name: 'mobile-portrait', width: 390, height: 844 },
  { name: 'mobile-short-landscape', width: 667, height: 375 },
  { name: 'mobile-landscape', width: 844, height: 390 },
  { name: 'tablet-portrait', width: 768, height: 1024 },
  { name: 'tablet-pro', width: 1024, height: 1366 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'ultrawide', width: 2560, height: 1440 },
];

test.describe('Adaptive screen compatibility across device classes', () => {
  for (const vp of VIEWPORTS) {
    test(`adapts cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto('/write');
      await page.getByLabel('Typewriter sheet editor').waitFor({ state: 'visible' });
      const writeMetrics = await page.evaluate(() => {
        const sheet = document.querySelector('[aria-label="Typewriter paper sheet"]');
        const toolbar = document.querySelector('[aria-label="Writing controls"]');
        const textarea = document.querySelector('textarea');
        const rod = document.querySelector('[class*="rodAssembly"]');
        return {
          hOverflow: document.documentElement.scrollWidth > window.innerWidth,
          vOverflow: document.documentElement.scrollHeight > window.innerHeight,
          sheetWidth: sheet?.getBoundingClientRect().width ?? 0,
          sheetHeight: sheet?.getBoundingClientRect().height ?? 0,
          rodBottom: rod?.getBoundingClientRect().bottom ?? 0,
          toolbarBox: toolbar?.getBoundingClientRect() ?? null,
          textareaFontPx: textarea ? parseFloat(getComputedStyle(textarea).fontSize) : 0,
          viewportHeight: window.innerHeight,
        };
      });

      expect(writeMetrics.hOverflow).toBe(false);
      expect(writeMetrics.vOverflow).toBe(false);
      expect(writeMetrics.sheetWidth).toBeGreaterThan(200);
      expect(writeMetrics.sheetWidth).toBeLessThanOrEqual(620);
      expect(writeMetrics.sheetHeight).toBeGreaterThan(80);
      expect(writeMetrics.toolbarBox).not.toBeNull();
      expect(writeMetrics.toolbarBox!.width).toBeLessThanOrEqual(vp.width);
      expect(writeMetrics.toolbarBox!.bottom).toBeLessThanOrEqual(vp.height);
      expect(writeMetrics.rodBottom).toBeLessThanOrEqual(writeMetrics.toolbarBox!.top + 1);
      // >= 16px prevents iOS Safari auto-zoom on tap
      expect(writeMetrics.textareaFontPx).toBeGreaterThanOrEqual(16);

      if (vp.name === 'mobile-short-landscape') {
        await page.screenshot({
          path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/responsive-landscape.png',
        });
      }
      if (vp.name === 'split-narrow') {
        await page.screenshot({
          path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/responsive-narrow.png',
        });
      }

      await page.goto('/');
      const homeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(homeOverflow).toBe(false);
    });
  }

  test('keeps active typing line visible when viewport shrinks (simulated mobile keyboard)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/write');

    await page.getByRole('region', { name: 'Typewriter paper sheet' }).click();
    const lines = Array.from({ length: 14 }, (_, i) => `Line ${i + 1} staying visible`).join('\n');
    await page.keyboard.type(lines, { delay: 1 });

    // Shrink viewport height to simulate mobile virtual keyboard taking lower half
    await page.setViewportSize({ width: 390, height: 420 });
    await page.waitForTimeout(150);

    const activeCheck = await page.evaluate(() => {
      const sheet = document.querySelector('[aria-label="Typewriter paper sheet"]');
      const caret = document.querySelector('[class*="caretAnchor"]');
      if (!sheet || !caret) return null;
      const sheetRect = sheet.getBoundingClientRect();
      const caretRect = caret.getBoundingClientRect();
      return {
        caretBottom: caretRect.bottom,
        sheetBottom: sheetRect.bottom,
        caretTop: caretRect.top,
        sheetTop: sheetRect.top,
        vOverflow: document.documentElement.scrollHeight > window.innerHeight,
      };
    });

    expect(activeCheck).not.toBeNull();
    expect(activeCheck!.vOverflow).toBe(false);
    expect(activeCheck!.caretBottom).toBeLessThanOrEqual(activeCheck!.sheetBottom + 2);
    expect(activeCheck!.caretTop).toBeGreaterThanOrEqual(activeCheck!.sheetTop);
  });
});
