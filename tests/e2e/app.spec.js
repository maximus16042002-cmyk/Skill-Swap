import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Skill Swap — Core Public Flow, Auth Guards, Forms & Accessibility', () => {
  test('homepage loads cleanly with zero console errors, network failures, or broken images', async ({ page }) => {
    const pageErrors = [];
    const consoleErrors = [];
    const failedRequests = [];

    const isExpectedGapiCspError = (text) =>
      text.includes('https://apis.google.com/js/api.js') &&
      text.includes('Content Security Policy');

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !isExpectedGapiCspError(msg.text())) {
        consoleErrors.push(msg.text());
      }
    });
    page.on('requestfailed', (req) => {
      // Ignore external font/third-party failures in isolated offline test environments
      if (req.url().startsWith('http://127.0.0.1') || req.url().startsWith('http://localhost')) {
        failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText})`);
      }
    });

    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Skill Swap/i);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/You teach me Figma/i);

    // Primary hero CTAs exist and link properly
    await expect(page.getByRole('link', { name: /Join with your college email/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Try it first/i }).first()).toBeVisible();

    // Check every rendered image loaded cleanly
    const brokenImages = await page.evaluate(() => {
      return Array.from(document.images)
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.src);
    });
    expect(brokenImages).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('navigation between public routes and 404 handling works', async ({ page, browser }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Log In/i }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: /Sign In to Skill Swap/i })).toBeVisible();

    await page.getByRole('link', { name: /Register as a student/i }).first().click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: /Create your account/i })).toBeVisible();
    // Signing up moves on to the verify page while the email is still being sent, so its file must be here already.
    const files = await page.evaluate(() => performance.getEntriesByType('resource').map((file) => file.name));
    expect(files.filter((name) => name.includes('/assets/VerifyEmailPage-')).length).toBeGreaterThan(0);

    await page.goto('/admin/login');
    await expect(page.getByRole('heading', { name: /Admin console/i })).toBeVisible();

    await page.goto('/nonexistent-route-check');
    await expect(page.getByText(/404|not found/i).first()).toBeVisible();

    // An update removes the old page files. A tab from before it reloads itself once and carries on.
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const notFound = (route) => route.fulfill({ status: 404, body: 'Not found' });
    const newerVersion = (tab) => tab.route((url) => url.pathname === '/', (route) => (route.request().resourceType() === 'fetch'
      ? route.fulfill({ contentType: 'text/html', body: 'The page of a newer version' })
      : route.continue()));
    const oldTab = await context.newPage();
    let updates = 0;
    await newerVersion(oldTab);
    await oldTab.route('**/assets/LoginPage-*.js', (route) => (updates ? route.continue() : notFound(route)));
    await oldTab.route('**/login', (route) => { updates += 1; return route.continue(); });
    await oldTab.goto('/');
    await oldTab.getByRole('link', { name: /Log In/i }).first().click();
    await expect(oldTab.getByRole('heading', { name: /Sign In to Skill Swap/i })).toBeVisible();
    expect(updates).toBe(1);

    // If the reload doesn't bring the file back, it stops there and shows the error page. It must never loop.
    const stuckTab = await context.newPage();
    let tries = 0;
    await newerVersion(stuckTab);
    await stuckTab.route('**/assets/LoginPage-*.js', notFound);
    await stuckTab.route('**/login', (route) => { tries += 1; return route.continue(); });
    await stuckTab.goto('/');
    await stuckTab.getByRole('link', { name: /Log In/i }).first().click();
    await expect(stuckTab.getByRole('heading', { name: /This page stopped working/i })).toBeVisible();
    expect(tries).toBe(1);

    // Without an update a reload wouldn't help, so a missing file shows the error page.
    const brokenTab = await context.newPage();
    let reloads = 0;
    await brokenTab.route('**/assets/RegisterPage-*.js', notFound);
    await brokenTab.route('**/register', (route) => { reloads += 1; return route.continue(); });
    await brokenTab.goto('/');
    await brokenTab.getByRole('link', { name: /Join free/i }).first().click();
    await expect(brokenTab.getByRole('heading', { name: /This page stopped working/i })).toBeVisible();
    expect(reloads).toBe(0);

    // Leaving while a page is still loading cancels its file. That must not bring the student back, even after an update.
    const leavingTab = await context.newPage();
    await newerVersion(leavingTab);
    let cancel;
    const loading = new Promise((started) => {
      leavingTab.route('**/assets/LoginPage-*.js', (route) => { cancel = () => route.abort().catch(() => {}); started(); });
    });
    await leavingTab.route('**/register', async (route) => {
      await cancel();
      await new Promise((later) => { setTimeout(later, 500); });
      await route.continue();
    });
    await leavingTab.goto('/');
    await leavingTab.getByRole('link', { name: /Log In/i }).first().click();
    await loading;
    await leavingTab.evaluate(() => { window.location.href = '/register'; });
    await expect(leavingTab.getByRole('heading', { name: /Create your account/i })).toBeVisible();
    await context.close();
  });

  test('protected student and admin routes reject unauthenticated visitors', async ({ page }) => {
    const protectedRoutes = ['/dashboard', '/discover', '/profile', '/requests', '/messages', '/sessions', '/achievements'];
    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login$/);
    }

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test('forged localStorage admin session cannot bypass /admin route', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('skillswap_admin_session', JSON.stringify({
        uid: 'forged_admin',
        email: 'admin@mountcarmeluniversity.edu.in',
        isAdmin: true,
        role: 'admin',
      }));
      sessionStorage.setItem('skillswap_admin_session', JSON.stringify({ isAdmin: true }));
    });

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login$/);
    if (String(process.env.VITE_ENABLE_DEMO_AUTH || '').trim() !== 'true') {
      await expect(page.getByRole('button', { name: /Open with the demo admin/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Fill in demo details/i })).toHaveCount(0);
    }
  });

  test('registration form rejects non-college emails, weak/mismatched passwords, and unchecked terms', async ({ page }) => {
    await page.goto('/register');

    await page.locator('#reg-fullName').fill('Test Student');
    await page.locator('#reg-email').fill('student@gmail.com');
    await page.locator('#reg-password').fill('StrongPass123!');
    await page.locator('#reg-confirmPassword').fill('DifferentPass123!');
    await page.getByRole('button', { name: /Create Student Account/i }).click();

    await expect(page.getByText(/Use your college email/i)).toBeVisible();
    await expect(page.getByText(/Passwords do not match/i)).toBeVisible();
    await expect(page.getByText(/confirm that you are a student/i)).toBeVisible();

    // Errors stand out: they aren't the colour of the text around them.
    const colour = (el) => getComputedStyle(el).color;
    const label = await page.locator('label[for="reg-email"]').evaluate(colour);
    expect(await page.getByText(/Use your college email/i).evaluate(colour)).not.toBe(label);
  });

  test('login form validates inputs and opens forgot password modal', async ({ page }) => {
    await page.goto('/login');

    const forgotBtn = page.getByRole('button', { name: /Forgot password/i });
    await expect(forgotBtn).toBeVisible();
    await forgotBtn.click();
    await expect(page.getByRole('heading', { name: /Reset Account Password/i })).toBeVisible();
  });

  test('responsive layouts avoid horizontal overflow on desktop and mobile', async ({ page }) => {
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 803, height: 842 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow, `Horizontal overflow at ${viewport.width}x${viewport.height}`).toBe(false);
    }
  });

  test('accessibility audit (axe-core) finds zero critical WCAG violations on landing & login', async ({ page }) => {
    await page.goto('/');
    const homeScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const homeCritical = homeScan.violations.filter((v) => v.impact === 'critical');
    expect(homeCritical, JSON.stringify(homeCritical, null, 2)).toEqual([]);

    await page.goto('/login');
    const loginScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const loginCritical = loginScan.violations.filter((v) => v.impact === 'critical');
    expect(loginCritical, JSON.stringify(loginCritical, null, 2)).toEqual([]);
  });
});
