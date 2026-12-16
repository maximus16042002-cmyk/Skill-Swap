import { test, expect } from '@playwright/test';

// Saves light-mode screenshots of the Discover page (desktop + phone) so the
// design case study can show the real app. Runs in the emulator CI job.
const EMULATOR_ENABLED = String(process.env.VITE_USE_EMULATORS || '').trim() === 'true';

test.describe('Discover page screenshots', () => {
  test.skip(!EMULATOR_ENABLED, 'Requires VITE_USE_EMULATORS=true with running Auth + Firestore emulators');

  test('capture desktop and mobile Discover', async ({ page, browserName }, testInfo) => {
    test.skip(browserName !== 'chromium', 'Screenshots are only needed once');
    await page.addInitScript(() => localStorage.setItem('mcc_collegiate_theme_v2', 'light'));
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/login');
    await page.getByRole('button', { name: /Ananya Sharma/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto('/discover');
    await expect(page.locator('article').first()).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(800); // let card entry animations finish
    await page.screenshot({ path: testInfo.outputPath('discover-desktop.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: testInfo.outputPath('discover-mobile.png'), fullPage: false });
  });
});
