/**
 * Skill Swap — Phase 5 Post-Deployment Live Staging QA
 * Target: https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app
 */
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const OUT_DIR = path.resolve('audit-results/phase5');
const SCREENSHOTS_DIR = path.join(OUT_DIR, 'screenshots');
const TRACES_DIR = path.join(OUT_DIR, 'traces');
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
fs.mkdirSync(TRACES_DIR, { recursive: true });

const TS = Date.now().toString().slice(-6);
const STAGING_STUDENT = {
  fullName: `Phase5 Staging ${TS}`,
  email: `p5.staging.${TS}@mccblr.edu.in`,
  password: `P5Staging#${TS}!`,
};

const report = {
  target: BASE_URL,
  timestamp: new Date().toISOString(),
  syntheticAccount: STAGING_STUDENT.email,
  headers: {},
  checks: [],
  accessibility: [],
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
};

function record(area, step, status, details = '') {
  report.checks.push({ area, step, status, details, timestamp: new Date().toISOString() });
  console.log(`[${status.toUpperCase()}] [${area}] ${step}${details ? ' — ' + details : ''}`);
}

async function runAxe(page, routeName) {
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const entry = {
    route: routeName,
    critical: scan.violations.filter((v) => v.impact === 'critical').map((v) => v.id),
    serious: scan.violations.filter((v) => v.impact === 'serious').map((v) => v.id),
    moderate: scan.violations.filter((v) => v.impact === 'moderate').map((v) => v.id),
  };
  report.accessibility.push(entry);
  console.log(`   [AXE] ${routeName}: critical=${entry.critical.length}, serious=${entry.serious.length}, moderate=${entry.moderate.length}`);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();

  page.on('pageerror', (e) => report.pageErrors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('accounts:signInWithPassword') && !m.text().includes('400')) {
      report.consoleErrors.push(m.text());
      console.log(`   [CONSOLE_ERR] ${m.text()}`);
    }
  });
  page.on('response', (resp) => {
    if (resp.status() >= 400 && !resp.url().includes('identitytoolkit.googleapis.com')) {
      report.failedRequests.push({ status: resp.status(), url: resp.url() });
    }
  });

  try {
    // 1. Landing Page, Security Headers & Responsive Check
    const homeResp = await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const hdrs = homeResp.headers();
    report.headers = {
      status: homeResp.status(),
      csp: Boolean(hdrs['content-security-policy']),
      hsts: Boolean(hdrs['strict-transport-security']),
      xFrameOptions: hdrs['x-frame-options'] || null,
      xContentTypeOptions: hdrs['x-content-type-options'] || null,
    };
    record('Technical', 'HTTP 200 & Security Headers (CSP, HSTS, X-Frame-Options)',
      homeResp.status() === 200 && report.headers.csp && report.headers.hsts ? 'pass' : 'fail',
      JSON.stringify(report.headers));
    await runAxe(page, 'Public /');
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01_staging_landing.png') });

    // Mobile responsiveness check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    record('Technical', 'Mobile viewport (390x844) renders without horizontal overflow', !mobileOverflow ? 'pass' : 'fail');
    await page.setViewportSize({ width: 1280, height: 800 });

    // 2. Unauthenticated Route Guards
    for (const r of ['/dashboard', '/discover', '/profile', '/requests', '/messages', '/sessions', '/achievements']) {
      await page.goto(`${BASE_URL}${r}`, { waitUntil: 'domcontentloaded' });
      await page.waitForURL('**/login', { timeout: 10000 });
    }
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
    await page.waitForURL('**/admin/login', { timeout: 10000 });
    record('Functional', 'Unauthenticated student & admin routes redirect cleanly', 'pass');

    // 3. Login & Admin Login axe-core + Invalid Password Check
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await runAxe(page, 'Public /admin/login');

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await runAxe(page, 'Public /login');
    await page.locator('#login-email').fill('nonexistent.p5@mccblr.edu.in');
    await page.locator('#login-password').fill('WrongPass123!');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    const loginErr = await page.locator('[role="alert"]').first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false);
    record('Functional', 'Invalid login credentials display visible [role="alert"]', loginErr ? 'pass' : 'fail');

    // 4. Live Staging Registration -> Email Verification Pending (No Firestore permission errors!)
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await runAxe(page, 'Public /register');

    await page.locator('#reg-fullName').fill(STAGING_STUDENT.fullName);
    await page.locator('#reg-email').fill(STAGING_STUDENT.email);
    await page.locator('#reg-course').selectOption({ index: 1 });
    await page.locator('#reg-yearSemester').selectOption({ index: 1 });
    await page.locator('#reg-password').fill(STAGING_STUDENT.password);
    await page.locator('#reg-confirmPassword').fill(STAGING_STUDENT.password);
    await page.locator('input[name="agreeTerms"]').check();
    await page.getByRole('button', { name: /Create Student Account/i }).click();

    await page.waitForURL('**/verify-email', { timeout: 15000 });
    await page.waitForTimeout(800);
    const onVerifyPage = page.url().includes('/verify-email');
    record('Functional', 'New staging registration routes to /verify-email (no premature dashboard redirect)', onVerifyPage ? 'pass' : 'fail', page.url());
    await runAxe(page, 'Live /verify-email');
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02_staging_verify_email.png') });

    // Confirm unverified user is blocked from /dashboard
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
    await page.waitForURL('**/verify-email', { timeout: 10000 });
    record('Functional', 'Unverified staging user blocked from /dashboard', page.url().includes('/verify-email') ? 'pass' : 'fail');

    // Confirm invalid/expired oobCode shows visible error alert
    await page.goto(`${BASE_URL}/verify-email?mode=verifyEmail&oobCode=invalid-staging-code-999`, { waitUntil: 'domcontentloaded' });
    const badCodeAlert = await page.locator('[role="alert"]').first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false);
    record('Functional', 'Invalid/expired verification link displays visible error alert on staging', badCodeAlert ? 'pass' : 'fail');
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03_staging_invalid_oobcode.png') });

    // Confirm Sign Out -> Login before verification routes back to /verify-email
    await page.goto(`${BASE_URL}/verify-email`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /Sign Out/i }).first().click();
    await page.waitForURL('**/login', { timeout: 10000 });
    await page.locator('#login-email').fill(STAGING_STUDENT.email);
    await page.locator('#login-password').fill(STAGING_STUDENT.password);
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.waitForURL('**/verify-email', { timeout: 15000 });
    record('Functional', 'Unverified staging login routes to /verify-email', page.url().includes('/verify-email') ? 'pass' : 'fail');

    // Verify zero Firestore permission errors occurred during registration & verification flow
    const permErrors = report.consoleErrors.filter((e) => e.includes('Missing or insufficient permissions'));
    record('Technical', 'Zero Firestore Missing/Insufficient Permissions errors on live staging', permErrors.length === 0 ? 'pass' : 'fail', `count=${permErrors.length}`);

  } catch (err) {
    console.error('[ERROR]:', err);
    record('Suite', 'Unhandled Exception', 'fail', err.message);
  } finally {
    await context.tracing.stop({ path: path.join(TRACES_DIR, 'staging.zip') });
    await browser.close();
    fs.writeFileSync(path.join(OUT_DIR, 'phase5-staging-results.json'), JSON.stringify(report, null, 2));
    console.log('\n[DONE] Saved phase5-staging-results.json, screenshots, and trace.');
  }
}

run();
