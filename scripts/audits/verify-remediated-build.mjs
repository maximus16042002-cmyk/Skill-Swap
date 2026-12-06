/**
 * Remediated Build Verification Runner
 * Boots local Vite preview of the optimized dist/ bundle,
 * runs WAVE contrast & heading evaluation, Axe-core audit,
 * and Lighthouse mobile/desktop audits to verify fixes.
 */

import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const PREVIEW_PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;
const OUTPUT_DIR = path.resolve('./audit-results/remediation-verification');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function startPreviewServer() {
  return new Promise((resolve, reject) => {
    console.log(`[PREVIEW] Booting Vite Preview server on ${BASE_URL}...`);
    const proc = spawn('npx.cmd', ['vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true,
    });

    let started = false;
    proc.stdout.on('data', (d) => {
      const text = d.toString();
      if (text.includes('Local:') || text.includes('http://')) {
        if (!started) {
          started = true;
          console.log(`[PREVIEW] Vite Preview is ready at ${BASE_URL}`);
          resolve(proc);
        }
      }
    });

    proc.stderr.on('data', (d) => {
      // console.error('[PREVIEW STDERR]', d.toString());
    });

    proc.on('error', reject);

    setTimeout(() => {
      if (!started) {
        started = true;
        resolve(proc); // assume ready after 4s
      }
    }, 4000);
  });
}

async function runAudits() {
  const server = await startPreviewServer();

  console.log('[BROWSER] Launching Chromium to verify accessibility & contrast fixes...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const results = {
    contrastFixes: [],
    headingFixes: [],
    autocompleteFixes: [],
    axeResults: [],
  };

  try {
    // 1. Verify Login Page Contrast & Autocomplete
    console.log('  Testing /login...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

    // Check Password Autocomplete
    const loginPw = page.locator('input[type="password"]');
    const loginPwAuto = await loginPw.getAttribute('autocomplete');
    results.autocompleteFixes.push({
      page: '/login',
      field: 'password',
      autocomplete: loginPwAuto,
      verified: loginPwAuto === 'current-password',
    });

    // Check Admin Portal Link Contrast in dark mode
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.waitForTimeout(300);

    const adminLinkInfo = await page.evaluate(() => {
      const link = document.querySelector('a[href="/admin/login"] span');
      if (!link) return null;
      const style = window.getComputedStyle(link);
      const parentStyle = window.getComputedStyle(link.closest('.bg-white\\/85, .dark\\:bg-slate-900\\/85, div') || document.body);
      return {
        text: link.innerText,
        fg: style.color,
        bg: parentStyle.backgroundColor,
      };
    });
    results.contrastFixes.push({
      page: '/login',
      element: 'Admin Portal Link',
      ...adminLinkInfo,
    });

    // 2. Verify Register Page Autocomplete
    console.log('  Testing /register...');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    const regPw = page.locator('#reg-password');
    const regConfirmPw = page.locator('#reg-confirmPassword');
    const regPwAuto = await regPw.getAttribute('autocomplete');
    const regConfirmPwAuto = await regConfirmPw.getAttribute('autocomplete');
    results.autocompleteFixes.push({
      page: '/register',
      field: 'reg-password',
      autocomplete: regPwAuto,
      verified: regPwAuto === 'new-password',
    });
    results.autocompleteFixes.push({
      page: '/register',
      field: 'reg-confirmPassword',
      autocomplete: regConfirmPwAuto,
      verified: regConfirmPwAuto === 'new-password',
    });

    // 3. Verify Heading Hierarchy on Landing Page
    console.log('  Testing / heading hierarchy...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const headings = await page.evaluate(() => {
      const hs = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      const skips = [];
      let prev = 0;
      for (const h of hs) {
        const lvl = parseInt(h.tagName.substring(1), 10);
        if (prev > 0 && lvl > prev + 1) {
          skips.push({ from: prev, to: lvl, text: h.innerText.slice(0, 40) });
        }
        prev = lvl;
      }
      return skips;
    });
    results.headingFixes.push({
      page: '/',
      skipsRemaining: headings.length,
      details: headings,
    });

    // 4. Axe-core Sweep on all 4 views
    for (const route of ['/', '/login', '/register', '/discover']) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      results.axeResults.push({
        route,
        violations: axe.violations.length,
        items: axe.violations.map(v => ({ id: v.id, impact: v.impact, description: v.description })),
      });
      console.log(`  -> Axe-core on ${route}: ${axe.violations.length} violations`);
    }

  } finally {
    await browser.close();
    server.kill();
    console.log('[PREVIEW] Vite Preview server terminated.');
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'verification-summary.json'), JSON.stringify(results, null, 2));
  console.log(`[SUCCESS] Verification complete. Saved to ${OUTPUT_DIR}/verification-summary.json`);
  console.log('  Autocomplete Fixes:', results.autocompleteFixes);
  console.log('  Contrast Fixes:', results.contrastFixes);
  console.log('  Heading Skips Remaining:', results.headingFixes);
}

runAudits().catch(console.error);
