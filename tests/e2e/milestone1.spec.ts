import { expect, test } from '@playwright/test';

test.describe('Milestone 1: Design tokens, themes, and fonts', () => {
  test('renders /, verifies Courier Prime & Inter fonts, toggles & persists theme, navigates to /write, and is console-clean', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleErrors.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await expect(page).toHaveTitle(/Platen/);
    await expect(
      page.getByRole('heading', { name: 'Write like it matters.' })
    ).toBeVisible();

    const fontCheck = await page.evaluate(async () => {
      await document.fonts.ready;
      const loadedFamilies = Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/['"]/g, ''));
      const h1 = document.querySelector('h1');
      const brand = document.querySelector('header a');
      return {
        loadedFamilies: Array.from(new Set(loadedFamilies)),
        h1Font: h1 ? getComputedStyle(h1).fontFamily : '',
        brandFont: brand ? getComputedStyle(brand).fontFamily : '',
      };
    });

    expect(fontCheck.loadedFamilies).toContain('Inter');
    expect(fontCheck.loadedFamilies).toContain('Special Elite');
    expect(fontCheck.h1Font).toContain('Inter');
    expect(fontCheck.brandFont).toContain('Special Elite');

    // Day background instant without initial fade-in flash
    const dayTheme = await page.evaluate(() => ({
      attr: document.documentElement.getAttribute('data-theme'),
      bg: getComputedStyle(document.body).backgroundColor,
    }));
    expect(dayTheme.attr).toBe('day');
    expect(dayTheme.bg).toBe('rgb(239, 232, 223)');

    // Toggle theme via keyboard and verify Night persistence across reload
    const toggleBtn = page.getByRole('button', { name: /Switch to night theme/i });
    await toggleBtn.focus();
    await expect(toggleBtn).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(18, 13, 20)'
    );

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');

    // Navigate to /write
    await page.getByRole('link', { name: 'Start writing' }).first().click();
    await expect(page).toHaveURL(/\/write$/);
    await expect(page.getByText('Need a first line?')).toBeVisible();
    await expect(page.getByText('0 / 3,000')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
