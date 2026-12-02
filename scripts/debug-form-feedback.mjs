import { chromium } from '@playwright/test';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('--- Checking /register ---');
  await page.goto('https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app/register');
  await page.waitForLoadState('networkidle');

  const emailInput = page.locator('input[type="email"]');
  await emailInput.fill('test@gmail.com');
  await emailInput.blur();
  await page.waitForTimeout(500);

  // Check all text on page
  const regErrors = await page.locator('.text-rose-500, .text-red-500, [role="alert"]').allInnerTexts();
  console.log('Register errors found:', regErrors);

  console.log('--- Checking /login ---');
  await page.goto('https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app/login');
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', 'synthetic.student@mccblr.edu.in');
  await page.fill('input[type="password"]', 'WrongPassword123!');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  const loginErrors = await page.locator('.text-rose-500, .text-red-500, [role="alert"], .bg-rose-50, .bg-red-50').allInnerTexts();
  console.log('Login errors found:', loginErrors);

  console.log('--- Checking /admin/login ---');
  await page.goto('https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app/admin/login');
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', 'nonadmin@mccblr.edu.in');
  await page.fill('input[type="password"]', 'WrongAdminPass!');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  const adminErrors = await page.locator('.text-rose-500, .text-red-500, [role="alert"], .bg-rose-50, .bg-red-50').allInnerTexts();
  console.log('Admin login errors found:', adminErrors);

  await browser.close();
}

run().catch(console.error);
