/**
 * Captures rendered screenshots across Desktop (1280x800), Tablet (768x1024),
 * and Mobile (390x844) for Impeccable visual design audit.
 * Runs against Firebase Auth + Firestore Emulators (seeded campus).
 */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = 4176;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve(process.env.VISUAL_AUDIT_OUT_DIR || 'audit-results/visual-audit');
fs.mkdirSync(OUT_DIR, { recursive: true });

function startPreview() {
  return new Promise((resolve) => {
    const proc = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let ready = false;
    proc.stdout.on('data', (d) => {
      if (!ready && d.toString().includes(`:${PORT}`)) {
        ready = true;
        setTimeout(() => resolve(proc), 400);
      }
    });
    setTimeout(() => { if (!ready) resolve(proc); }, 3500);
  });
}

async function shot(page, name, vp = { width: 1280, height: 800 }, fullPage = false) {
  await page.setViewportSize(vp);
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT_DIR, `${name}.png`), fullPage });
  console.log(`[SHOT] ${name}.png (${vp.width}x${vp.height})`);
}

async function run() {
  const server = await startPreview();
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  try {
    // Public routes
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await shot(page, '01_landing_desktop', { width: 1280, height: 800 }, false);
    await shot(page, '01b_landing_mobile', { width: 390, height: 844 }, false);

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await shot(page, '02_login_desktop');

    await page.goto(`${BASE_URL}/register`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await shot(page, '03_register_desktop');

    // Sign in as seeded Ananya Sharma -> capture /verify-email -> verify via Auth Emulator OOB -> /dashboard
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /Ananya Sharma/i }).click();
    await page.waitForURL('**/verify-email', { timeout: 15000 });
    await page.waitForTimeout(600);
    await shot(page, '03b_verify_email_desktop');

    await page.getByRole('button', { name: /Resend Verification Email/i }).click();
    await page.waitForTimeout(800);
    // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- Local Firebase Auth Emulator requires HTTP on 127.0.0.1:9099
    const oobResp = await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-skill-swap/oobCodes');
    const oobData = await oobResp.json();
    const codes = (oobData.oobCodes || []).filter((c) => c.email === 'ananya.sharma@mccblr.edu.in' && c.requestType === 'VERIFY_EMAIL');
    const code = codes[codes.length - 1]?.oobCode;
    await page.goto(`${BASE_URL}/verify-email?mode=verifyEmail&oobCode=${encodeURIComponent(code)}`, { waitUntil: 'domcontentloaded' });
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await page.waitForTimeout(1000);

    await shot(page, '04_dashboard_desktop', { width: 1280, height: 800 });
    await shot(page, '04b_dashboard_tablet', { width: 768, height: 1024 });
    await shot(page, '04c_dashboard_mobile', { width: 390, height: 844 });
    await page.setViewportSize({ width: 1280, height: 800 });

    // Discover + Empty State
    await page.goto(`${BASE_URL}/discover`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await shot(page, '05_discover_desktop');
    await page.getByLabel('Search students').fill('zzzz_no_match');
    await page.waitForTimeout(400);
    await shot(page, '05b_discover_empty_state');

    // Student public profile + Swap modal
    await page.getByLabel('Search students').clear();
    await page.waitForTimeout(400);
    await page.locator('a[href*="/student/"]').first().click();
    await page.waitForURL('**/student/**', { timeout: 10000 });
    await page.waitForTimeout(600);
    await shot(page, '06_student_profile_desktop');

    // Own profile, Requests, Messages, Sessions, Achievements
    for (const [r, name] of [
      ['/requests', '07_requests_desktop'],
      ['/messages', '08_messages_desktop'],
      ['/sessions', '09_sessions_desktop'],
      ['/achievements', '10_achievements_desktop'],
      ['/profile', '11_profile_desktop'],
    ]) {
      await page.goto(`${BASE_URL}${r}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(800);
      await shot(page, name);
    }

    // Admin Console
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await page.locator('#admin-email').fill('admin@mccblr.edu.in');
    await page.locator('#admin-password').fill('admin12345');
    await page.getByRole('button', { name: /Access Admin Control Center/i }).click();
    await page.waitForURL('**/admin', { timeout: 15000 });
    await page.waitForTimeout(1000);
    await shot(page, '12_admin_desktop');
  } finally {
    await browser.close();
    server.kill();
  }
}

run();
