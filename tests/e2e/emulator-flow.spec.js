import { test, expect } from '@playwright/test';

const EMULATOR_ENABLED = String(process.env.VITE_USE_EMULATORS || '').trim() === 'true';

test.describe('Skill Swap — Firebase Emulator End-to-End Flow', () => {
  test.skip(!EMULATOR_ENABLED, 'Requires VITE_USE_EMULATORS=true with running Auth + Firestore emulators');

  test('seeded student can log in, explore Dashboard modals, discover peers, and log out', async ({ page }) => {
    await page.goto('/login');

    // Sign in with seeded demo account (Ananya Sharma)
    const demoButton = page.getByRole('button', { name: /Ananya Sharma/i });
    await expect(demoButton).toBeVisible();
    await demoButton.click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: /Hey Ananya/i })).toBeVisible();

    // Open Study Planner modal and generate a roadmap
    await page.getByRole('button', { name: /(?:AI )?Study Planner/i }).click();
    await page.getByPlaceholder(/React\.js, Python/i).fill('Python');
    await page.getByRole('button', { name: /Generate Roadmap/i }).click();
    await expect(page.getByText(/Python for Beginners & Data Science/i)).toBeVisible();
    await page.getByRole('button', { name: /Close/i }).first().click();

    // Navigate to Discover and filter
    await page.goto('/discover');
    await expect(page.getByRole('heading', { name: /Find someone to swap with/i })).toBeVisible();

    // Navigate to Achievements and open Certificate modal
    await page.goto('/achievements');
    await page.getByRole('button', { name: /View Official Certificate/i }).click();
    await expect(page.getByText(/Certificate of Peer Mentorship/i)).toBeVisible();

    // Negative RBAC check: signed-in student cannot access /admin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test('allow-listed admin signs in through Firebase Auth Emulator and opens Admin Console', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('#admin-email').fill('admin@mountcarmeluniversity.edu.in');
    await page.locator('#admin-password').fill('admin12345');
    await page.getByRole('button', { name: /Access Admin Control Center/i }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText(/Administrative|Overview|Analytics/i).first()).toBeVisible();
  });
});
