import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

/**
 * Permanent Regression Suite for Autonomous QA Remediations.
 * Verifies accessibility compliance, responsive viewport bounds,
 * and security RBAC boundaries.
 */

test.describe('Autonomous QA — Verified Remediation & Regression Suite', () => {

  test('A11Y-1: Modal close button has accessible name and passes button-name check', async ({ page }) => {
    // Authenticate student to access dashboard
    await page.goto('/login');
    const demoBtn = page.getByRole('button', { name: /Ananya Sharma/i });
    if (await demoBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await demoBtn.click();
    } else {
      await page.locator('#login-email, input[type="email"]').first().fill('ananya.sharma@mountcarmeluniversity.edu.in');
      await page.locator('#login-password, input[type="password"]').first().fill('skillswap123');
      await page.locator('button[type="submit"]').first().click();
    }
    await page.waitForURL(url => url.pathname.includes('/dashboard'), { timeout: 15000 });

    // Open Study Planner Modal
    await page.getByRole('button', { name: /(?:AI )?Study Planner/i }).click();

    // Verify modal close button has an accessible name
    const modalCloseBtn = page.locator('div.fixed.z-50 button:has(svg.lucide-x)').first();
    await expect(modalCloseBtn).toBeVisible();
    await expect(modalCloseBtn).toHaveAccessibleName(/close/i);

    // Axe audit specifically for button-name on the open modal
    const a11y = await new AxeBuilder({ page })
      .include('div.fixed.z-50')
      .withRules(['button-name'])
      .analyze();

    // Must have zero button-name violations
    expect(a11y.violations.filter(v => v.id === 'button-name')).toHaveLength(0);
  });

  test('A11Y-2: Brand logo links have discernible text across public and auth views', async ({ page }) => {
    for (const route of ['/login', '/register', '/discover']) {
      await page.goto(route);
      const brandLink = page.locator('a[href="/"]').first();
      await expect(brandLink).toBeVisible();
      await expect(brandLink).toHaveAccessibleName(/skill swap|home/i);

      const a11y = await new AxeBuilder({ page })
        .include('a[href="/"]')
        .withRules(['link-name'])
        .analyze();

      expect(a11y.violations.filter(v => v.id === 'link-name')).toHaveLength(0);
    }
  });

  test('A11Y-3: Notification dot badges use valid ARIA semantics without prohibited attributes', async ({ page }) => {
    await page.goto('/login');
    const demoBtn = page.getByRole('button', { name: /Ananya Sharma/i });
    if (await demoBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await demoBtn.click();
    } else {
      await page.locator('#login-email, input[type="email"]').first().fill('ananya.sharma@mountcarmeluniversity.edu.in');
      await page.locator('#login-password, input[type="password"]').first().fill('skillswap123');
      await page.locator('button[type="submit"]').first().click();
    }
    await page.waitForURL(url => url.pathname.includes('/dashboard'), { timeout: 15000 });

    // Axe audit specifically for aria-prohibited-attr across dashboard notifications
    const a11y = await new AxeBuilder({ page })
      .withRules(['aria-prohibited-attr'])
      .analyze();

    expect(a11y.violations.filter(v => v.id === 'aria-prohibited-attr')).toHaveLength(0);
  });

  test('A11Y-4: Search and account controls match visible labels in accessible names', async ({ page }) => {
    await page.goto('/login');
    const demoBtn = page.getByRole('button', { name: /Ananya Sharma/i });
    if (await demoBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await demoBtn.click();
    } else {
      await page.locator('#login-email, input[type="email"]').first().fill('ananya.sharma@mountcarmeluniversity.edu.in');
      await page.locator('#login-password, input[type="password"]').first().fill('skillswap123');
      await page.locator('button[type="submit"]').first().click();
    }
    await page.waitForURL(url => url.pathname.includes('/dashboard'), { timeout: 15000 });

    // Check account menu button accessible name contains student's name
    const accountBtn = page.locator('header').getByRole('button', { name: /Ananya/i }).first();
    await expect(accountBtn).toBeVisible();

    const a11y = await new AxeBuilder({ page })
      .include('header')
      .withRules(['label-content-name-mismatch'])
      .analyze();

    expect(a11y.violations.filter(v => v.id === 'label-content-name-mismatch')).toHaveLength(0);
  });

  test('A11Y-5: Scrollable level ladder region has keyboard focusability and accessible role', async ({ page }) => {
    await page.goto('/login');
    const demoBtn = page.getByRole('button', { name: /Ananya Sharma/i });
    if (await demoBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await demoBtn.click();
    } else {
      await page.locator('#login-email, input[type="email"]').first().fill('ananya.sharma@mountcarmeluniversity.edu.in');
      await page.locator('#login-password, input[type="password"]').first().fill('skillswap123');
      await page.locator('button[type="submit"]').first().click();
    }
    await page.waitForURL(url => url.pathname.includes('/dashboard'), { timeout: 15000 });

    await page.goto('/achievements');
    const ladderRegion = page.locator('[role="region"][aria-label*="level" i]').first();
    await expect(ladderRegion).toBeVisible();
    await expect(ladderRegion).toHaveAttribute('tabindex', '0');

    const a11y = await new AxeBuilder({ page })
      .include('[role="region"][aria-label*="level" i]')
      .withRules(['scrollable-region-focusable'])
      .analyze();

    expect(a11y.violations.filter(v => v.id === 'scrollable-region-focusable')).toHaveLength(0);
  });

  test('LAYOUT-1: Viewport maintains zero page-level horizontal overflow across required breakpoints', async ({ page }) => {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1280, height: 720 },
      { width: 803, height: 842 },
      { width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);

      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          hasOverflow: doc.scrollWidth > doc.clientWidth,
        };
      });

      expect(overflow.hasOverflow, `Page-level overflow detected at ${vp.width}x${vp.height}: scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth}`).toBe(false);
    }
  });

  test('SEC-1: Student registration strictly blocks non-college email domains', async ({ page }) => {
    await page.goto('/register');
    await page.locator('input[type="email"], #email').first().fill('external-attacker@gmail.com');
    await page.locator('input[type="password"]').first().fill('Password123!');
    await page.getByRole('button', { name: /create|register|sign up|join/i }).first().click();

    // Verify submission is blocked and does not navigate to dashboard
    await expect(page).not.toHaveURL(/\/dashboard$/);
    const bodyText = await page.textContent('body');
    expect(bodyText).toMatch(/college email/i);
  });

  test('SEC-2: Authenticated student cannot access administrator control center', async ({ page }) => {
    // Authenticate student
    await page.goto('/login');
    const demoBtn = page.getByRole('button', { name: /Ananya Sharma/i });
    if (await demoBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await demoBtn.click();
    } else {
      await page.locator('#login-email, input[type="email"]').first().fill('ananya.sharma@mountcarmeluniversity.edu.in');
      await page.locator('#login-password, input[type="password"]').first().fill('skillswap123');
      await page.locator('button[type="submit"]').first().click();
    }
    await page.waitForURL(url => url.pathname.includes('/dashboard'), { timeout: 15000 });

    // Attempt direct access to /admin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByText(/Administrator Access|Control Center/i).first()).toBeVisible();
  });
});
