import { test, expect } from '@playwright/test';

// Walks through the two tasks the Discover redesign is built for:
// (a) find someone who can teach you X and wants to learn Y, (b) request a swap.
const EMULATOR_ENABLED = String(process.env.VITE_USE_EMULATORS || '').trim() === 'true';

test.describe('Discover redesign flows', () => {
  test.skip(!EMULATOR_ENABLED, 'Requires VITE_USE_EMULATORS=true with running Auth + Firestore emulators');

  test('filter by skills, then request a swap from the card', async ({ page, browserName }, testInfo) => {
    test.skip(browserName !== 'chromium', 'One browser is enough for this flow');
    await page.addInitScript(() => localStorage.setItem('mcc_collegiate_theme_v2', 'light'));
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/login');
    await page.getByRole('button', { name: /Ananya Sharma/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/discover');

    // Three plain-language tabs
    for (const name of [/Two-way swaps/, /Can teach you/, /Everyone/]) {
      await expect(page.getByRole('tab', { name })).toBeVisible();
    }
    await page.getByRole('tab', { name: /Everyone/ }).click();
    await expect(page.locator('article').first()).toBeVisible({ timeout: 15000 });

    // Task A: one Filters button opens a sheet with both skill filters
    await page.getByRole('button', { name: /Filters/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await expect(sheet).toBeVisible();
    const teach = sheet.getByLabel('They can teach me');
    const firstSkill = await teach.locator('option').nth(1).getAttribute('value');
    await teach.selectOption(firstSkill);
    await page.waitForTimeout(400);
    await page.screenshot({ path: testInfo.outputPath('filters-open.png') });
    await sheet.getByRole('button', { name: /^Show \d+ students?$/ }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole('button', { name: new RegExp(`Remove filter Can teach me: ${firstSkill}`) })).toBeVisible();

    // Clearing filters brings everyone back
    await page.getByRole('button', { name: 'Clear all' }).click();

    // Task B: request a swap straight from a card
    const requestBtn = page.getByRole('button', { name: 'Request swap' }).first();
    await expect(requestBtn).toBeVisible();
    await requestBtn.click();
    await expect(page.getByText(/Request a swap with/)).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: testInfo.outputPath('request-modal.png') });
  });
});
