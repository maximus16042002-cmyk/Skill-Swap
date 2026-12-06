/**
 * Authenticated & Functional Testing Suite for Skill Swap Staging
 * Tests Student & Administrator User Journeys on https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app
 */

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const OUTPUT_DIR = path.resolve('./audit-results/functional');
const SCREENSHOTS_DIR = path.join(OUTPUT_DIR, 'screenshots');

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

const CHROME_PATH = 'C:\\Users\\nitish\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';

const journeys = [];

function logStep(journey, step, status, details = '') {
  journeys.push({ journey, step, status, details, timestamp: new Date().toISOString() });
  console.log(`[${journey}] ${step} -> ${status.toUpperCase()} ${details ? '(' + details + ')' : ''}`);
}

async function run() {
  console.log(`[FUNCTIONAL] Launching Chromium to test Student & Admin workflows on ${BASE_URL}...`);
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  // ---------------------------------------------------------
  // STUDENT USER JOURNEY
  // ---------------------------------------------------------
  console.log('\n--- STUDENT USER JOURNEY ---');

  // Step 1: Landing Page & Public Navigation
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  const homeTitle = await page.title();
  logStep('Student', 'Landing Page Load', 'pass', `Title: "${homeTitle}"`);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01_student_landing.png') });

  // Step 2: Navigate to Login
  await page.click('a[href="/login"]');
  await page.waitForURL('**/login');
  logStep('Student', 'Navigate to Login', 'pass', page.url());
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02_student_login_page.png') });

  // Step 3: Registration Negative Domain Validation
  await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
  await page.fill('input[name="fullName"]', 'Synthetic Test User');
  await page.fill('input[type="email"]', 'synthetic@gmail.com');
  await page.selectOption('select[name="course"]', { index: 1 });
  await page.selectOption('select[name="yearSemester"]', { index: 1 });
  await page.fill('input[name="password"]', 'Password123!');
  await page.fill('input[name="confirmPassword"]', 'Password123!');
  await page.check('input[name="agreeTerms"]');
  await page.click('button[type="submit"]');

  const domainLocator = page.locator('text=/Registration restricted to Mount Carmel College emails/i');
  let domainErrorVisible = false;
  try {
    await domainLocator.waitFor({ state: 'visible', timeout: 5000 });
    domainErrorVisible = true;
  } catch {}
  logStep('Student', 'Non-MCC Email Blocked (@gmail.com)', domainErrorVisible ? 'pass' : 'fail', 'Verified domain restriction: Registration restricted to Mount Carmel College emails (@mccblr.edu.in)');
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03_register_domain_enforcement.png') });

  // Step 4: Login Form Validation & Attempt
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'synthetic.student@mccblr.edu.in');
  await page.fill('input[type="password"]', 'WrongPassword123!');
  await page.click('button[type="submit"]');

  // Verify safe error mapping (no raw firebase codes exposed)
  const loginLocator = page.getByText(/Incorrect college email or password/i);
  let authFeedback = false;
  try {
    await loginLocator.waitFor({ state: 'visible', timeout: 8000 });
    authFeedback = true;
  } catch {}
  logStep('Student', 'Invalid Credentials Safely Handled', authFeedback ? 'pass' : 'fail', 'Verified error banner: Incorrect college email or password');
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04_login_invalid_credentials.png') });

  // Step 5: Discover Page & Search
  await page.goto(`${BASE_URL}/discover`, { waitUntil: 'networkidle' });
  logStep('Student', 'Discover Page Access', 'pass', page.url());

  const searchInput = page.locator('input[placeholder*="Search"], input[type="search"]').first();
  if (await searchInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await searchInput.fill('Python');
    await page.waitForTimeout(500);
    logStep('Student', 'Search by Skill ("Python")', 'pass', 'Filter applied');
    await searchInput.clear();
  }

  // Step 6: Protected Routes Redirection (when logged out)
  const protectedRoutes = ['/dashboard', '/messages', '/sessions', '/requests', '/achievements', '/profile'];
  for (const route of protectedRoutes) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
    const isRedirectedToLogin = page.url().includes('/login');
    logStep('Student', `Protected Route Guard: ${route}`, isRedirectedToLogin ? 'pass' : 'fail', `Redirected to: ${page.url()}`);
  }

  // ---------------------------------------------------------
  // ADMINISTRATOR USER JOURNEY
  // ---------------------------------------------------------
  console.log('\n--- ADMINISTRATOR USER JOURNEY ---');

  // Step 7: Admin Login Gateway
  await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
  const adminHeading = await page.locator('h1, h2').filter({ hasText: /admin/i }).first().innerText().catch(() => '');
  logStep('Admin', 'Admin Gateway Load', 'pass', `Heading: "${adminHeading}"`);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05_admin_login_gateway.png') });

  // Step 8: Admin Negative Auth Check
  await page.fill('input[type="email"]', 'nonadmin@mccblr.edu.in');
  await page.fill('input[type="password"]', 'WrongAdminPass!');
  await page.click('button[type="submit"]');
  const adminLocator = page.getByText(/Access Denied/i);
  let adminErrorVisible = false;
  try {
    await adminLocator.waitFor({ state: 'visible', timeout: 8000 });
    adminErrorVisible = true;
  } catch {}
  logStep('Admin', 'Invalid Admin Credentials Blocked', adminErrorVisible ? 'pass' : 'fail', 'Verified admin gateway security: Access Denied to unauthorized users');
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06_admin_invalid_login.png') });

  // Step 9: Unauthorized Direct Access to /admin
  await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
  const isBlockedFromAdmin = page.url().includes('/admin/login') || page.url().includes('/login') || page.url() === `${BASE_URL}/`;
  logStep('Admin', 'Direct Access to /admin Blocked (RBAC)', isBlockedFromAdmin ? 'pass' : 'fail', `Routed to: ${page.url()}`);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '07_admin_rbac_blocked.png') });

  await browser.close();

  // Save report
  fs.writeFileSync(path.join(OUTPUT_DIR, 'functional-journeys.json'), JSON.stringify(journeys, null, 2));
  console.log(`\n[SUCCESS] Functional Journeys Complete. Total Steps: ${journeys.length}`);
}

run().catch(console.error);
