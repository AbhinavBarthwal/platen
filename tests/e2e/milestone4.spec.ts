import { expect, test } from '@playwright/test';

test.describe('Milestone 4: Night mode and lamp cone', () => {
  test('respects prefers-color-scheme dark on first visit, toggles lamp smoothly, and tracks carriage head', async ({
    page,
  }) => {
    const consoleIssues: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    // Simulate OS dark mode preference on first visit
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/write');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 13, 20)');

    const lamp = page.getByTestId('lamp-overlay');
    await expect(lamp).toHaveCSS('opacity', '1');

    // Type multiple lines so upper lines fall into shadow and active line is illuminated
    await page.getByRole('region', { name: 'Typewriter paper sheet' }).click();
    const lines = [
      'Line one drifting up into soft darkness above.',
      'Line two settling quietly beneath the platen roller.',
      'Line three approaching the warm amber edge.',
      'Line four entering the cone of evening lamplight.',
      'Line five glows clearly right above the rod.',
      'Short',
    ];
    await page.keyboard.type(lines.join('\n'), { delay: 4 });
    await page.waitForTimeout(200);

    const lampLeftX = await page.evaluate(() => {
      const col = document.querySelector('[class*="typewriterColumn"]') as HTMLElement | null;
      return col ? parseFloat(col.style.getPropertyValue('--lamp-x')) : 0;
    });
    expect(lampLeftX).toBeGreaterThan(5);
    expect(lampLeftX).toBeLessThan(30);

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m4-lamp-left.png',
    });

    // Type further to the right and confirm lamp cone moves with carriage head
    await page.keyboard.type(' line extending across the warm desk lamp beam', {
      delay: 4,
    });
    await page.waitForTimeout(200);

    const lampRightX = await page.evaluate(() => {
      const col = document.querySelector('[class*="typewriterColumn"]') as HTMLElement | null;
      return col ? parseFloat(col.style.getPropertyValue('--lamp-x')) : 0;
    });
    expect(lampRightX).toBeGreaterThan(lampLeftX + 35);

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m4-lamp-right.png',
    });

    // Also capture Phone Night & iPad Night renders to verify proportions match video
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m4-phone-night.png',
    });

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(150);
    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m4-ipad-night.png',
    });

    await page.setViewportSize({ width: 1280, height: 800 });

    // Toggle to Day mode via toolbar and verify lamp switches off smoothly
    await page.getByRole('button', { name: 'Switch to day mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'day');
    await expect(lamp).toHaveCSS('opacity', '0');

    // Choice persists even though OS prefers dark mode
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'day');
    await expect(lamp).toHaveCSS('opacity', '0');

    expect(consoleIssues).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
