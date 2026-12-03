import { expect, test } from '@playwright/test';

test.describe('Milestone 3: Typing engine, feed, carriage, correction, and 3,000-char cap', () => {
  test('types on paper, tracks carriage & return, feeds upward, shows xxx backspace, enforces cap & auto-hides toolbar', async ({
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

    const editor = page.getByLabel('Typewriter sheet editor');
    await page.getByRole('region', { name: 'Typewriter paper sheet' }).click();
    await expect(editor).toBeFocused();

    // Measure carriage head starting left position
    const headLocator = page.getByTestId('carriage-head');
    const startLeft = await headLocator.evaluate((el) => el.getBoundingClientRect().left);

    // Type a line + emoji + non-Latin script (21 user-perceived graphemes)
    await page.keyboard.type('Hello Platen ✍️ 日本語 हिंदी', { delay: 10 });
    const sheet = page.getByTestId('paper-sheet');
    await expect(sheet).toHaveAttribute('data-typing-active', 'true');
    await expect(page.getByText('21 / 3,000')).toBeVisible();
    await expect(page.getByText('Need a first line?')).toBeHidden();

    // After pausing typing (>420ms), sheet settles back forward
    await page.waitForTimeout(500);
    await expect(sheet).toHaveAttribute('data-typing-active', 'false');

    // Verify carriage head moved right
    await page.waitForTimeout(150);
    const afterTypeLeft = await headLocator.evaluate((el) => el.getBoundingClientRect().left);
    expect(afterTypeLeft).toBeGreaterThan(startLeft + 40);

    // Deterministic jitter check: capture first 'H' transform before & after adding text
    const firstGlyphStyleBefore = await page
      .getByTestId('mirror-glyph')
      .first()
      .getAttribute('style');

    // Press Enter and verify carriage returns left & earlier line feeds upward
    const firstGlyphTopBefore = await page
      .getByTestId('mirror-glyph')
      .first()
      .evaluate((el) => el.getBoundingClientRect().top);

    await page.keyboard.press('Enter');
    await page.keyboard.type('Second line');
    await page.waitForTimeout(260);

    const afterReturnLeft = await headLocator.evaluate((el) => el.getBoundingClientRect().left);
    expect(afterReturnLeft).toBeLessThan(afterTypeLeft);

    const firstGlyphTopAfter = await page
      .getByTestId('mirror-glyph')
      .first()
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(firstGlyphTopAfter).toBeLessThan(firstGlyphTopBefore);

    const firstGlyphStyleAfter = await page
      .getByTestId('mirror-glyph')
      .first()
      .getAttribute('style');
    expect(firstGlyphStyleAfter).toBe(firstGlyphStyleBefore);

    // Backspace shows temporary struck-through "xxx" ghost before disappearing
    await page.keyboard.press('Backspace');
    await expect(page.getByTestId('correction-mark')).toBeVisible();
    await page.waitForTimeout(300);
    await expect(page.getByTestId('correction-mark')).toHaveCount(0);

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m3-typing.png',
    });

    // Toolbar auto-hides after 3s of typing and returns on mouse move
    const toolbarWrap = page.getByRole('navigation', { name: 'Typewriter tools' });
    await page.waitForTimeout(3150);
    await expect(toolbarWrap).toHaveCSS('opacity', '0');

    await page.mouse.move(400, 400);
    await expect(toolbarWrap).toHaveCSS('opacity', '1');

    // Paste trimming test + 2900 amber warning + 3000 jam state + New page reset
    await editor.fill('');
    await editor.evaluate((el: HTMLTextAreaElement) => {
      el.focus();
      const dt = new DataTransfer();
      dt.setData('text/plain', 'a'.repeat(3050));
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    });

    await expect(page.getByText('3,000 / 3,000')).toBeVisible();
    await expect(
      page.getByText('Trimmed 50 characters to fit the 3,000-character page.')
    ).toBeVisible();

    // Trying to type at 3,000 jams and shows New page banner
    await page.keyboard.type('z');
    await expect(page.getByText('Page full. Start a new one.')).toBeVisible();
    await expect(page.getByText('3,000 / 3,000')).toBeVisible();

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m3-jam.png',
    });

    // Start new page clears text and restores 0 / 3,000
    await page.getByRole('button', { name: 'New page' }).click();
    await expect(page.getByText('0 / 3,000')).toBeVisible();
    await expect(page.getByText('Need a first line?')).toBeVisible();

    // Check amber warning state at 2,910 chars (waits for 120ms CSS color transition)
    await editor.fill('b'.repeat(2910));
    const warningCounter = page.getByText('2,910 / 3,000');
    await expect(warningCounter).toBeVisible();
    await expect(warningCounter).toHaveCSS('color', 'rgb(138, 83, 0)');

    expect(consoleIssues).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
