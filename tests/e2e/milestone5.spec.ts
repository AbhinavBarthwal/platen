import { expect, test } from '@playwright/test';

test.describe('Milestone 5: Sound system and settings', () => {
  test('is off by default, shows opt-in hint on first keystroke, unlocks sound, and persists settings', async ({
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

    // Type first character -> sound off by default -> shows Enable sound hint
    await page.getByRole('region', { name: 'Typewriter paper sheet' }).click();
    await page.keyboard.type('Click');

    await expect(page.getByText('Typewriter sound is muted.')).toBeVisible();
    await page.getByRole('button', { name: 'Enable sound' }).click();
    await expect(page.getByText('Typewriter sound is muted.')).toBeHidden();

    // Open Sound popover
    await page.getByRole('button', { name: 'Sound settings' }).click();
    const dialog = page.getByRole('dialog', { name: 'Sound settings' });
    await expect(dialog).toBeVisible();

    const soundSwitch = page.getByRole('switch', {
      name: /Mechanical key/i,
    });
    await expect(soundSwitch).toHaveAttribute('aria-checked', 'true');

    // Adjust volume slider and ring bell
    const slider = page.getByRole('slider', { name: 'Volume' });
    await slider.fill('80');
    await expect(page.getByText('80%')).toBeVisible();
    await page.getByRole('button', { name: 'Ring carriage bell' }).click();

    // Escape closes popover
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Sound state & volume persist across reload
    await page.reload();
    await page.getByRole('button', { name: 'Sound settings' }).click();
    await expect(soundSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByText('80%')).toBeVisible();

    expect(consoleIssues).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
