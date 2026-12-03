import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Milestone 9: Accessibility and typing responsiveness', () => {
  test('passes WCAG 2.1 AA axe audit on / and /write in both Day and Night modes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // Landing page — Day
    await page.goto('/');
    const homeDayResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(homeDayResults.violations).toEqual([]);

    // Landing page — Night
    await page.getByRole('button', { name: /Switch to night theme/i }).click();
    await page.waitForTimeout(450);
    const homeNightResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(homeNightResults.violations).toEqual([]);

    // Writing app — Night (with sample text)
    await page.goto('/write');
    await page.getByLabel('Typewriter sheet editor').click();
    await page.keyboard.type('Accessibility audit sample.');
    await page.waitForTimeout(150);

    const writeNightResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(writeNightResults.violations).toEqual([]);

    // Writing app — Day
    await page.getByRole('button', { name: 'Switch to day mode' }).click();
    await page.waitForTimeout(450);
    const writeDayResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(writeDayResults.violations).toEqual([]);
  });

  test('keeps keystroke-to-paint latency well below 200ms', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/write');

    const editor = page.getByLabel('Typewriter sheet editor');
    await editor.click();

    // Measure input -> next animation frame timings across 25 rapid keystrokes
    const maxDelayMs = await page.evaluate(async () => {
      const ta = document.querySelector('textarea')!;
      const timings: number[] = [];

      for (let i = 0; i < 25; i++) {
        const start = performance.now();
        ta.value = ta.value + 'a';
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise((r) => requestAnimationFrame(r));
        timings.push(performance.now() - start);
      }

      return Math.max(...timings);
    });

    expect(maxDelayMs).toBeLessThan(200);
  });
});
