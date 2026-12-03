import { expect, test } from '@playwright/test';

test.describe('Milestone 8: Landing page and scroll story', () => {
  test('supports live 150-char hero typing, scroll-driven Day->Night story, features, FAQ, and mobile responsiveness', async ({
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
    await page.goto('/');

    // Hero live miniature sheet (150-char cap)
    const miniEditor = page.getByLabel('Typewriter sheet editor');
    await miniEditor.click();
    await page.keyboard.type('Testing live hero paper.');
    await expect(page.getByText('24 / 150')).toBeVisible();
    await page.waitForTimeout(150);

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m8-landing-hero.png',
    });

    // Filling past 150 caps cleanly and offers link to /write
    await miniEditor.fill('x'.repeat(150));
    await expect(page.getByText('150 / 150')).toBeVisible();
    await page.keyboard.type('y');
    await expect(page.getByText('Demo sheet full (150).')).toBeVisible();

    // Scroll story transitions into night phase when scrolling through #how-it-feels
    const storyTrack = page.locator('#how-it-feels');
    const storyBox = await storyTrack.boundingBox();
    expect(storyBox).not.toBeNull();
    await page.evaluate((y) => window.scrollTo(0, y), storyBox!.y + storyBox!.height * 0.55);
    await page.waitForTimeout(250);
    await expect(page.locator('[data-night-active="true"]')).toBeVisible();

    await page.screenshot({
      path: '/Users/abhinavbarthwal/.gemini/antigravity/brain/8cafc6df-6bbc-494f-b76a-1208a3b35c27/scratch/m8-landing-story.png',
    });

    // Features (6), placeholder, FAQ (4), footer credits
    await expect(page.locator('#features article')).toHaveCount(6);
    await expect(page.getByText('Testimonials placeholder')).toBeVisible();
    await expect(page.getByText('Why 3,000 characters?')).toBeVisible();
    await page.getByText('Why 3,000 characters?').click();
    await expect(page.getByText(/450–550 words/)).toBeVisible();
    await expect(page.getByText(/Special Elite/)).toBeVisible();

    // Mobile check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);

    expect(consoleIssues).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('renders static Day & Night comparison when prefers-reduced-motion is reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await expect(
      page.getByText('Reduced motion is enabled, showing Day and Night side by side.')
    ).toBeVisible();
    await expect(page.getByText('Day mode')).toBeVisible();
    await expect(page.getByText('Night mode & lamp cone')).toBeVisible();
  });
});
