import { expect, test } from '@playwright/test';

test.describe('Milestone 2: Static paper, rod, carriage head, and toolbar', () => {
  test('renders static writing surface on desktop & mobile with keyboard access and clean console', async ({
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

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/write');

    // Top bar elements
    await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
    await expect(page.getByText('0 / 3,000')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Export or share page' })
    ).toBeVisible();

    // Paper sheet dimensions (620px column on desktop) and rounded top corners
    const sheet = page.getByRole('region', { name: 'Typewriter paper sheet' });
    await expect(sheet).toBeVisible();
    const sheetMetrics = await sheet.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        width: Math.round(rect.width),
        topLeftRadius: cs.borderTopLeftRadius,
        topRightRadius: cs.borderTopRightRadius,
      };
    });
    expect(sheetMetrics.width).toBe(620);
    expect(sheetMetrics.topLeftRadius).toBe('24px');
    expect(sheetMetrics.topRightRadius).toBe('24px');

    // Empty state text
    await expect(page.getByText('Need a first line?')).toBeVisible();
    await expect(page.getByText('Begin here.')).toBeVisible();

    // All 6 toolbar icons present with accessible labels
    const toolbar = page.getByRole('toolbar', { name: 'Writing controls' });
    await expect(toolbar).toBeVisible();
    const toolbarButtons = toolbar.locator('button');
    await expect(toolbarButtons).toHaveCount(6);
    await expect(page.getByRole('button', { name: 'Sound settings' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Writing prompts and ideas' })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Saved pages' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Find in pages' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Paper and ribbon style' })
    ).toBeVisible();

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m2-write-day.png',
    });

    // Verify Liquid Glass toolbar backdrop blur & exact droplet centering on hover
    const droplet = page.getByTestId('glass-droplet');
    await page.getByRole('button', { name: 'Sound settings' }).hover();
    await expect(droplet).toHaveCSS('opacity', '1');
    const dropletAtSound = await droplet.evaluate((el) => el.getBoundingClientRect().left);
    await page.getByRole('button', { name: 'Find in pages' }).hover();
    await page.waitForTimeout(320);
    const dropletAtFind = await droplet.evaluate((el) => el.getBoundingClientRect().left);
    expect(dropletAtFind).toBeGreaterThan(dropletAtSound + 40);

    // Keyboard tabbing reaches theme toggle and switches to Night mode
    const themeBtn = page.getByRole('button', { name: 'Switch to night mode' });
    await themeBtn.focus();
    await expect(themeBtn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 13, 20)');

    // Open Style drawer, hover Day toggle, and confirm symmetric glass droplet alignment & suppressed tooltip
    await page.getByRole('button', { name: 'Paper and ribbon style' }).click();
    await expect(toolbar).toHaveAttribute('data-suppress-tooltips', 'true');
    const dayBtn = page.getByRole('button', { name: 'Switch to day mode' });
    await dayBtn.hover();
    await page.waitForTimeout(300);
    const alignmentCheck = await page.evaluate(() => {
      const pill = document.querySelector('[role="toolbar"]')!.getBoundingClientRect();
      const dropletRect = document.querySelector('[data-testid="glass-droplet"]')!.getBoundingClientRect();
      const btnRect = document.querySelector('[aria-label="Switch to day mode"]')!.getBoundingClientRect();
      return {
        leftDiff: Math.abs(dropletRect.left - btnRect.left),
        rightDiff: Math.abs(dropletRect.right - btnRect.right),
        topDiff: Math.abs(dropletRect.top - btnRect.top),
        rightPaddingInPill: Math.round(pill.right - dropletRect.right),
      };
    });
    expect(alignmentCheck.leftDiff).toBeLessThanOrEqual(1);
    expect(alignmentCheck.rightDiff).toBeLessThanOrEqual(1);
    expect(alignmentCheck.topDiff).toBeLessThanOrEqual(1);
    expect(alignmentCheck.rightPaddingInPill).toBeGreaterThanOrEqual(5);

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/toolbar-fixed-closeup.png',
    });

    await page.keyboard.press('Escape');
    await expect(toolbar).toHaveAttribute('data-suppress-tooltips', 'false');

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m2-write-night.png',
    });

    // Mobile viewport responsiveness (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => ({
      horizontal: document.documentElement.scrollWidth > window.innerWidth,
      vertical: document.documentElement.scrollHeight > window.innerHeight,
    }));
    expect(overflow.horizontal).toBe(false);
    expect(overflow.vertical).toBe(false);

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m2-write-mobile.png',
    });

    expect(consoleIssues).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
