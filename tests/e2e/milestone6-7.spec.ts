import { expect, test } from '@playwright/test';

test.describe('Milestones 6 & 7: Pages, autosave, prompts, find, style, strict mode, and export', () => {
  test('autosaves and restores across reload, manages pages, searches, styles, and exports PNG/TXT', async ({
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

    // Type onto first page and wait for 500ms IndexedDB autosave
    const editor = page.getByLabel('Typewriter sheet editor');
    await editor.click();
    await page.keyboard.type('First sheet with keyword lantern in the evening.');
    await page.waitForTimeout(700);

    // Reload and verify text persisted
    await page.reload();
    await expect(page.getByLabel('Typewriter sheet editor')).toHaveValue(
      'First sheet with keyword lantern in the evening.'
    );

    // Style popover: switch paper to Lilac, size to L, ribbon to Red, and test Strict mode
    await page.getByRole('button', { name: 'Paper and ribbon style' }).click();
    await expect(
      page.getByRole('dialog', { name: 'Paper and ribbon style' })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Lilac' }).click();
    await page.getByRole('button', { name: 'L', exact: true }).click();
    await page.getByRole('button', { name: 'Red' }).click();
    await page
      .getByRole('switch', { name: /Strict mode/i })
      .click();
    await page.keyboard.press('Escape');

    await expect(
      page.getByRole('region', { name: 'Typewriter paper sheet' })
    ).toHaveAttribute('data-paper', 'lilac');

    // Verify Strict mode strikes through instead of deleting on Backspace
    await page.getByLabel('Typewriter sheet editor').click();
    await page.keyboard.type(' end');
    await page.keyboard.press('Backspace');
    const strictVal = await page.getByLabel('Typewriter sheet editor').inputValue();
    expect(strictVal.includes('\u0336')).toBe(true);

    // Prompts drawer: shuffle and insert onto a new page
    await page.getByRole('button', { name: 'Writing prompts and ideas' }).click();
    await expect(page.getByRole('dialog', { name: 'Writing prompts and ideas' })).toBeVisible();
    const promptBefore = await page
      .locator('[class*="promptQuote"]')
      .textContent();
    await page.getByRole('button', { name: 'Shuffle' }).click();
    const promptAfter = await page
      .locator('[class*="promptQuote"]')
      .textContent();
    expect(promptAfter).not.toBe(promptBefore);
    await page.getByRole('button', { name: 'New page with prompt' }).click();

    await expect(page.getByLabel('Typewriter sheet editor')).toHaveValue(
      `${promptAfter}\n\n`
    );

    // Pages drawer: rename second page and verify both pages listed
    await page.getByRole('button', { name: 'Saved pages' }).click();
    await expect(page.getByText('Pages (2)')).toBeVisible();
    await page.getByRole('button', { name: /^Rename / }).first().click();
    const titleInput = page.getByLabel('Page title');
    await titleInput.fill('Evening Prompt');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Evening Prompt')).toBeVisible();
    await page.keyboard.press('Escape');

    // Find bar: search for 'lantern' across saved pages and jump to page 1
    await page.getByRole('button', { name: 'Find in pages' }).click();
    await page.getByLabel('Search text').fill('lantern');
    await expect(page.getByText('Other pages (1)')).toBeVisible();
    await page.getByRole('dialog', { name: 'Find in pages' }).getByRole('button', { name: /lantern/i }).click();
    await expect(page.getByLabel('Typewriter sheet editor')).toHaveValue(/lantern/);
    await page.keyboard.press('Escape');

    // Export modal: verify 1080x1350 preview, PNG download, and TXT download
    await page.getByRole('button', { name: 'Export or share page' }).click();
    const exportDialog = page.getByRole('dialog', {
      name: 'Export and share page',
    });
    await expect(exportDialog).toBeVisible();
    await expect(
      page.getByAltText(/Preview of exported 1080 by 1350/)
    ).toBeVisible();

    const [txtDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download .txt' }).click(),
    ]);
    expect(txtDownload.suggestedFilename()).toMatch(/\.txt$/);

    // Re-open and test PNG download (disable navigator.share in test so download triggers deterministically)
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'canShare', {
        value: undefined,
        configurable: true,
      });
    });
    await page.getByRole('button', { name: 'Export or share page' }).click();
    const [pngDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /PNG/i }).click(),
    ]);
    expect(pngDownload.suggestedFilename()).toMatch(/\.png$/);

    // Delete page confirmation workflow in Pages drawer
    await page.getByRole('button', { name: 'Saved pages' }).click();
    await page.getByRole('button', { name: /Delete Evening Prompt/ }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByText('Pages (1)')).toBeVisible();

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m6-lilac-strict.png',
    });

    expect(consoleIssues).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
