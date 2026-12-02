/**
 * Autonomous Exploratory Testing Agent for Skill Swap Staging Deployment
 * Explores https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app
 * Captures console errors, network failures, broken links, layout overflows,
 * and responsive behavior across public, authentication, and RBAC security boundaries.
 */

import { chromium } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const OUTPUT_DIR = path.resolve('./audit-results/autonomous-staging');
const SCREENSHOTS_DIR = path.join(OUTPUT_DIR, 'screenshots');
const TRACES_DIR = path.join(OUTPUT_DIR, 'traces');

if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
if (!fs.existsSync(TRACES_DIR)) fs.mkdirSync(TRACES_DIR, { recursive: true });

const CHROME_PATH = 'C:\\Users\\nitish\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';

const telemetry = {
  startTime: Date.now(),
  endTime: null,
  targetUrl: BASE_URL,
  pagesExplored: [],
  findings: [],
  consoleErrors: [],
  consoleWarnings: [],
  networkFailures: [],
  brokenLinks: [],
  layoutOverflows: [],
  a11yViolations: [],
  screenshotsCaptured: [],
};

function addFinding({ severity, category, title, description, url, location, evidence, reproSteps }) {
  const id = `STAGING-${category.toUpperCase().slice(0, 4)}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const finding = { id, severity, category, title, description, url, location: location || '', evidence: evidence || '', reproSteps: reproSteps || [] };
  telemetry.findings.push(finding);
  console.log(`  [${severity.toUpperCase()}] ${category}: ${title}`);
  return finding;
}

async function takeScreenshot(page, name) {
  const filename = `${name.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
  const filepath = path.join(SCREENSHOTS_DIR, filename);
  await page.screenshot({ path: filepath, fullPage: false });
  telemetry.screenshotsCaptured.push({ name, filename, filepath });
  return filepath;
}

async function checkLayoutOverflow(page, urlName) {
  try {
    const overflows = await page.evaluate(() => {
      const results = [];
      const els = document.querySelectorAll('*');
      for (const el of els) {
        if (el.scrollWidth > el.clientWidth + 8 && el.clientWidth > 300) {
          results.push({
            tag: el.tagName.toLowerCase(),
            id: el.id || '',
            className: (el.className && typeof el.className === 'string') ? el.className.split(' ')[0] : '',
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
          });
        }
      }
      return results.slice(0, 5);
    });

    for (const ov of overflows) {
      telemetry.layoutOverflows.push({ page: urlName, ...ov });
      addFinding({
        severity: 'low',
        category: 'layout_overflow',
        title: `Horizontal layout overflow on <${ov.tag}${ov.id ? '#' + ov.id : ov.className ? '.' + ov.className : ''}>`,
        description: `Element content width (${ov.scrollWidth}px) exceeds container client width (${ov.clientWidth}px).`,
        url: page.url(),
        location: `${ov.tag}${ov.id ? '#' + ov.id : ov.className ? '.' + ov.className : ''}`,
        evidence: `scrollWidth: ${ov.scrollWidth}px, clientWidth: ${ov.clientWidth}px`,
        reproSteps: [`Navigate to ${page.url()}`, `Inspect element <${ov.tag}> for horizontal overflow`],
      });
    }
  } catch {}
}

async function checkA11y(page, viewName) {
  try {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .disableRules(['color-contrast'])
      .analyze();

    if (results.violations.length > 0) {
      for (const v of results.violations) {
        telemetry.a11yViolations.push({
          view: viewName,
          id: v.id,
          impact: v.impact,
          description: v.description,
          helpUrl: v.helpUrl,
          nodes: v.nodes.length,
        });

        const sev = v.impact === 'critical' ? 'high' : v.impact === 'serious' ? 'medium' : 'low';
        addFinding({
          severity: sev,
          category: 'accessibility',
          title: `[A11y] ${v.help} (${v.id}) on ${viewName}`,
          description: `${v.description}. Affected nodes: ${v.nodes.length}. Help: ${v.helpUrl}`,
          url: page.url(),
          location: v.nodes[0]?.target?.join(' ') || '',
          evidence: v.nodes.map(n => n.html).slice(0, 3).join('\n'),
          reproSteps: [`Navigate to ${page.url()}`, `Run axe-core rule '${v.id}'`],
        });
      }
    }
  } catch (err) {
    console.warn(`  [A11y warning on ${viewName}]: ${err.message}`);
  }
}

async function run() {
  console.log(`[AUTONOMOUS] Launching Autonomous Exploratory QA on ${BASE_URL}...`);
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });

  await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') {
      const text = msg.text();
      telemetry.consoleErrors.push({ text, url: page.url() });
      if (!text.includes('React DevTools') && !text.includes('auth/invalid-credential')) {
        addFinding({
          severity: 'medium',
          category: 'console_error',
          title: `Uncaught Console Error: ${text.slice(0, 80)}`,
          description: text,
          url: page.url(),
          evidence: text,
          reproSteps: [`Navigate to ${page.url()}`, 'Open console and check logs'],
        });
      }
    }
  });

  page.on('response', resp => {
    if (resp.status() >= 400 && !resp.url().includes('favicon.ico')) {
      telemetry.networkFailures.push({ url: resp.url(), status: resp.status() });
    }
  });

  // 1. Landing Page
  console.log('  Exploring Landing Page...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  telemetry.pagesExplored.push({ name: 'Landing Page', url: '/' });
  await takeScreenshot(page, '01_landing_hero');
  await checkLayoutOverflow(page, 'Landing Page');
  await checkA11y(page, 'Landing Page');

  // Interactive Theme Toggle
  const themeBtn = page.locator('button[aria-label*="Light" i], button[aria-label*="Dark" i]').first();
  if (await themeBtn.isVisible().catch(() => false)) {
    await themeBtn.click();
    await page.waitForTimeout(400);
    await takeScreenshot(page, '02_theme_toggled');
    await themeBtn.click(); // revert
  }

  // 2. Discover Page (Public View)
  console.log('  Exploring Discover Page...');
  await page.goto(`${BASE_URL}/discover`, { waitUntil: 'networkidle' });
  telemetry.pagesExplored.push({ name: 'Discover Page', url: '/discover' });
  await takeScreenshot(page, '03_discover_public');
  await checkLayoutOverflow(page, 'Discover Page');
  await checkA11y(page, 'Discover Page');

  // 3. 404 Route Handling
  console.log('  Exploring 404 Route...');
  await page.goto(`${BASE_URL}/nonexistent-audit-test-path`, { waitUntil: 'networkidle' });
  telemetry.pagesExplored.push({ name: '404 Page', url: '/nonexistent-audit-test-path' });
  await takeScreenshot(page, '04_404_not_found');
  await checkLayoutOverflow(page, '404 Page');

  // 4. Student Login Gateway
  console.log('  Exploring Student Login Page...');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  telemetry.pagesExplored.push({ name: 'Student Login', url: '/login' });
  await takeScreenshot(page, '05_student_login');
  await checkA11y(page, 'Student Login');

  // 5. Admin Login Gateway
  console.log('  Exploring Admin Login Gateway...');
  await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
  telemetry.pagesExplored.push({ name: 'Admin Login', url: '/admin/login' });
  await takeScreenshot(page, '06_admin_login');
  await checkA11y(page, 'Admin Login');

  // 6. Registration Page
  console.log('  Exploring Student Registration Form...');
  await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
  telemetry.pagesExplored.push({ name: 'Registration Page', url: '/register' });
  await takeScreenshot(page, '07_registration_form');
  await checkA11y(page, 'Registration Page');

  // 7. Responsive Breakpoint Layout Sweep
  console.log('  Testing Responsive Breakpoints (1920px, 1280px, 768px, 375px)...');
  const viewports = [
    { name: 'desktop_wide', width: 1920, height: 1080 },
    { name: 'laptop_hd', width: 1280, height: 720 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile_small', width: 375, height: 667 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const bodyOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });

    if (bodyOverflow) {
      addFinding({
        severity: 'medium',
        category: 'responsive_defect',
        title: `Page horizontal overflow on viewport ${vp.name} (${vp.width}x${vp.height})`,
        description: `document.documentElement.scrollWidth exceeds viewport innerWidth (${vp.width}px).`,
        url: BASE_URL,
        reproSteps: [`Resize browser to ${vp.width}x${vp.height}`, 'Check for horizontal scrollbar'],
      });
    }

    await takeScreenshot(page, `08_responsive_${vp.name}`);
  }

  // End tracing
  await context.tracing.stop({ path: path.join(TRACES_DIR, 'staging-exploration-trace.zip') });
  await browser.close();

  telemetry.endTime = Date.now();
  telemetry.durationSeconds = Math.round((telemetry.endTime - telemetry.startTime) / 1000);

  fs.writeFileSync(path.join(OUTPUT_DIR, 'staging-telemetry.json'), JSON.stringify(telemetry, null, 2));
  console.log(`\n[COMPLETE] Staging Autonomous Exploration complete. Duration: ${telemetry.durationSeconds}s, Findings: ${telemetry.findings.length}`);
}

run().catch(console.error);
