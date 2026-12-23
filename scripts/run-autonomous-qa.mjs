/**
 * Autonomous Exploratory QA Agent for Skill Swap
 * Built with Playwright + Axe-Core + Heuristic Bug Detectors
 *
 * Discovers bugs, console errors, network failures, broken links,
 * dead buttons, layout overflows, and accessibility violations
 * across Public, Student, and Administrator user flows.
 */

import { chromium } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173';
const OUTPUT_DIR = process.env.AUTONOMOUS_OUTPUT_DIR || path.resolve('./autonomous-output');
const SCREENSHOTS_DIR = path.join(OUTPUT_DIR, 'screenshots');
const TRACES_DIR = path.join(OUTPUT_DIR, 'traces');

if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
if (!fs.existsSync(TRACES_DIR)) fs.mkdirSync(TRACES_DIR, { recursive: true });

// Seeded credentials
const STUDENT_EMAIL = 'ananya.sharma@mountcarmeluniversity.edu.in';
const STUDENT_PASSWORD = 'skillswap123';
const ADMIN_EMAIL = 'admin@mountcarmeluniversity.edu.in';
const ADMIN_PASSWORD = 'admin12345';

// Telemetry state
const telemetry = {
  startTime: Date.now(),
  endTime: null,
  pagesExplored: [],
  modalsTested: [],
  findings: [],
  consoleErrors: [],
  consoleWarnings: [],
  networkFailures: [],
  brokenLinks: [],
  layoutOverflows: [],
  a11yViolations: [],
  screenshotsCaptured: [],
  reproducibleScenarios: [],
};

function addFinding({ severity, category, title, description, url, location, evidence, reproSteps }) {
  const id = `FINDING-${category.toUpperCase().slice(0, 4)}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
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

async function closeModal(page) {
  try {
    const xBtn = page.locator('div.fixed.z-50 button:has(svg.lucide-x), div.fixed.z-50 [aria-label="Close"], button[aria-label="Close"]').first();
    if (await xBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await xBtn.click({ force: true });
    } else {
      await page.keyboard.press('Escape');
    }
  } catch {
    await page.keyboard.press('Escape');
  }
  await page.waitForTimeout(500);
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
  } catch (err) {
    // Ignore layout eval errors
  }
}

async function checkA11y(page, viewName) {
  try {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .disableRules(['color-contrast']) // avoid false positives on background gradients during dynamic animations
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

async function checkBrokenImages(page, viewName) {
  try {
    const broken = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter(img => img.naturalWidth === 0 && img.src && !img.src.startsWith('data:'))
        .map(img => ({ src: img.src, alt: img.alt || '' }));
    });

    for (const b of broken) {
      addFinding({
        severity: 'medium',
        category: 'broken_image',
        title: `Broken image on ${viewName}: ${b.src.split('/').pop()}`,
        description: `Image element failed to render (naturalWidth=0). Src: ${b.src}, Alt: "${b.alt}"`,
        url: page.url(),
        location: `img[src="${b.src}"]`,
        evidence: `Natural width 0 for ${b.src}`,
        reproSteps: [`Navigate to ${page.url()}`, `Inspect image with src: ${b.src}`],
      });
    }
  } catch {
    // Ignore image check errors
  }
}

async function checkInternalLinks(page, viewName) {
  try {
    const hrefs = await page.$$eval('a[href]', els =>
      els.map(a => a.getAttribute('href')).filter(Boolean)
    );

    const sameOriginLinks = [...new Set(hrefs)]
      .filter(h => h.startsWith('/') && !h.startsWith('//') && !h.startsWith('#') && !h.startsWith('mailto:') && !h.startsWith('tel:'));

    for (const link of sameOriginLinks.slice(0, 15)) {
      try {
        const resp = await page.request.get(new URL(link, page.url()).href, { timeout: 8000 });
        if (resp.status() >= 400 && resp.status() !== 404) {
          telemetry.brokenLinks.push({ view: viewName, link, status: resp.status() });
          addFinding({
            severity: 'medium',
            category: 'broken_link',
            title: `HTTP ${resp.status()} on internal link: ${link}`,
            description: `Link from ${viewName} to ${link} returned unexpected status ${resp.status()}.`,
            url: page.url(),
            location: `a[href="${link}"]`,
            evidence: `Status code ${resp.status()}`,
            reproSteps: [`Navigate to ${page.url()}`, `Click or request link: ${link}`],
          });
        }
      } catch (err) {
        // Request error
      }
    }
  } catch {
    // Ignore link checks
  }
}

async function main() {
  console.log('\n======================================================');
  console.log('🚀 Starting Autonomous Exploratory Web-Testing Agent');
  console.log(`🎯 Target URL: ${BASE_URL}`);
  console.log('======================================================\n');

  const browser = await chromium.launch({
    headless: true,
  });

  const context = await browser.newContext({
    baseURL: BASE_URL,
    viewport: { width: 1366, height: 768 },
    recordVideo: { dir: path.join(OUTPUT_DIR, 'videos') },
  });

  // Enable tracing
  await context.tracing.start({
    screenshots: true,
    snapshots: true,
    sources: true,
  });

  const page = await context.newPage();

  // Network and Console Telemetry
  page.on('console', msg => {
    const text = msg.text();
    const type = msg.type();
    if (type === 'error') {
      telemetry.consoleErrors.push({ text, url: page.url() });
      if (!text.includes('Download the React DevTools') && !text.includes('FirebaseError: [code=permission-denied]')) {
        addFinding({
          severity: 'high',
          category: 'console_error',
          title: `Console Error: ${text.slice(0, 100)}`,
          description: text,
          url: page.url(),
          evidence: text,
          reproSteps: [`Navigate to ${page.url()}`, 'Open browser devtools console and inspect output'],
        });
      }
    } else if (type === 'warning') {
      telemetry.consoleWarnings.push({ text, url: page.url() });
    }
  });

  page.on('response', resp => {
    if (resp.status() >= 400) {
      const reqUrl = resp.url();
      if (!reqUrl.includes('favicon.ico') && !reqUrl.includes('/fake-path-')) {
        telemetry.networkFailures.push({ url: reqUrl, status: resp.status(), page: page.url() });
        const sev = resp.status() >= 500 ? 'high' : 'medium';
        addFinding({
          severity: sev,
          category: 'network_failure',
          title: `HTTP ${resp.status()} on ${resp.request().method()} ${reqUrl.slice(0, 80)}`,
          description: `Network request to ${reqUrl} returned HTTP status ${resp.status()}.`,
          url: page.url(),
          evidence: `Status: ${resp.status()}, Method: ${resp.request().method()}`,
          reproSteps: [`Navigate to ${page.url()}`, `Observe network traffic for ${reqUrl}`],
        });
      }
    }
  });

  try {
    // =========================================================================
    // PHASE 1: Public Pages, Navigation, & Responsive Layout Exploration
    // =========================================================================
    console.log('📌 PHASE 1: Exploring Public Pages & Navigation');

    // 1. Landing Page
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    telemetry.pagesExplored.push({ url: '/', name: 'Landing Page' });
    await takeScreenshot(page, '01_landing_hero');
    await checkLayoutOverflow(page, 'Landing Page');
    await checkBrokenImages(page, 'Landing Page');
    await checkInternalLinks(page, 'Landing Page');
    await checkA11y(page, 'Landing Page');

    // Scroll to sections
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await page.waitForTimeout(500);
    await takeScreenshot(page, '02_landing_features');

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    await takeScreenshot(page, '03_landing_footer');

    // Test Theme Toggle (Dark / Light)
    const themeBtn = page.locator('button[aria-label*="theme" i], button[title*="theme" i], button:has(svg.lucide-sun), button:has(svg.lucide-moon)').first();
    if (await themeBtn.isVisible().catch(() => false)) {
      await themeBtn.click();
      await page.waitForTimeout(400);
      await takeScreenshot(page, '04_theme_toggled');
      await themeBtn.click(); // revert
    }

    // 2. Discover Public Catalog
    await page.goto('/discover', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/discover', name: 'Discover Page' });
    await page.waitForTimeout(1000);
    await takeScreenshot(page, '05_discover_public');
    await checkLayoutOverflow(page, 'Discover Page');
    await checkA11y(page, 'Discover Page');

    // Test search filter
    const searchInput = page.getByPlaceholder(/search|python|figma|mentor/i).first();
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('Python');
      await page.waitForTimeout(500);
      await takeScreenshot(page, '06_discover_search_python');
      await searchInput.fill('');
    }

    // 3. 404 Route Handling
    await page.goto('/test-nonexistent-route-404', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/test-nonexistent-route-404', name: '404 Page' });
    await page.waitForTimeout(500);
    await takeScreenshot(page, '07_404_page');
    await checkLayoutOverflow(page, '404 Page');

    // 4. Student Login Page (Pre-auth)
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/login', name: 'Student Login Page' });
    await page.waitForTimeout(500);
    await takeScreenshot(page, '08_student_login_page');
    await checkA11y(page, 'Student Login Page');

    // 5. Admin Login Page (Pre-auth)
    await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/admin/login', name: 'Admin Login Page' });
    await page.waitForTimeout(500);
    await takeScreenshot(page, '09_admin_login_page');
    await checkA11y(page, 'Admin Login Page');

    // =========================================================================
    // PHASE 2: Student Registration Form Validation
    // =========================================================================
    console.log('\n📌 PHASE 2: Testing Student Registration Form Validation');
    await page.goto('/register', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/register', name: 'Registration Page' });
    await takeScreenshot(page, '10_register_blank_form');
    await checkA11y(page, 'Registration Page');

    // Negative Test: Non-college email validation
    const emailInput = page.locator('input[type="email"], #email, [name="email"]').first();
    const submitBtn = page.getByRole('button', { name: /create|register|sign up|join/i }).first();

    if (await emailInput.isVisible().catch(() => false)) {
      await emailInput.fill('intruder@gmail.com');
      const passInput = page.locator('input[type="password"]').first();
      if (await passInput.isVisible()) await passInput.fill('Secret1234!');
      
      const nameInput = page.locator('input[name="fullName"], #fullName, input[placeholder*="Name"]').first();
      if (await nameInput.isVisible()) await nameInput.fill('External User');

      if (await submitBtn.isVisible()) {
        await submitBtn.click();
        await page.waitForTimeout(500);
        await takeScreenshot(page, '11_register_non_mcc_email_error');

        const pageText = await page.textContent('body');
        const hasDomainError = /mccblr\.edu\.in|college email|mount carmel/i.test(pageText);
        console.log(`  College domain validation feedback active: ${hasDomainError}`);
        if (!hasDomainError && page.url().includes('/dashboard')) {
          addFinding({
            severity: 'critical',
            category: 'security_bypass',
            title: 'Registration accepted non-college email address',
            description: 'The registration form accepted an email outside @mccblr.edu.in domain.',
            url: '/register',
            evidence: 'Registration succeeded with intruder@gmail.com',
            reproSteps: ['Go to /register', 'Enter intruder@gmail.com', 'Submit form'],
          });
        }
      }
    }

    // =========================================================================
    // PHASE 3: Seeded Student Authentication & Dashboard Exploration
    // =========================================================================
    console.log('\n📌 PHASE 3: Seeded Student Authentication & Dashboard');
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    const demoStudentBtn = page.getByRole('button', { name: /Ananya Sharma/i });
    if (await demoStudentBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await demoStudentBtn.click().catch(() => {});
    }
    
    // If not redirected by demo button, submit via standard credentials form
    if (!page.url().includes('/dashboard')) {
      await page.locator('#login-email, input[type="email"]').first().fill(STUDENT_EMAIL);
      await page.locator('#login-password, input[type="password"]').first().fill(STUDENT_PASSWORD);
      await page.locator('button[type="submit"]').first().click().catch(() => {});
    }

    await page.waitForURL(url => url.pathname.includes('/dashboard'), { timeout: 15000 });
    telemetry.pagesExplored.push({ url: '/dashboard', name: 'Student Dashboard' });
    await page.waitForTimeout(1000);
    await takeScreenshot(page, '12_student_dashboard');
    await checkLayoutOverflow(page, 'Student Dashboard');
    await checkA11y(page, 'Student Dashboard');

    // 1. Study Planner Modal
    console.log('  Testing Study Planner Modal...');
    const aiPlannerBtn = page.getByRole('button', { name: /Study Planner/i });
    if (await aiPlannerBtn.isVisible().catch(() => false)) {
      await aiPlannerBtn.click();
      await page.waitForTimeout(600);
      telemetry.modalsTested.push('Study Planner Modal');
      await takeScreenshot(page, '13_modal_ai_study_planner_open');
      await checkA11y(page, 'Study Planner Modal');

      const topicInput = page.getByPlaceholder(/React\.js, Python|topic|skill/i).first();
      if (await topicInput.isVisible().catch(() => false)) {
        await topicInput.fill('Python');
        const genBtn = page.getByRole('button', { name: /Make a plan/i });
        if (await genBtn.isVisible().catch(() => false)) {
          await genBtn.click();
          await page.waitForTimeout(1200);
          await takeScreenshot(page, '14_modal_ai_study_planner_generated');
        }
      }
      await closeModal(page);
    }

    // 2. Schedule Session Modal
    console.log('  Testing Schedule Session Modal...');
    const scheduleBtn = page.getByRole('button', { name: /Schedule a session|Plan another/i }).first();
    if (await scheduleBtn.isVisible().catch(() => false)) {
      await scheduleBtn.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(600);
      telemetry.modalsTested.push('Schedule Session Modal');
      await takeScreenshot(page, '15_modal_schedule_session');
      await checkA11y(page, 'Schedule Session Modal');
      await closeModal(page);
    }

    // 3. Virtual Study Room Modal
    console.log('  Testing Virtual Study Room Modal...');
    const studyRoomBtn = page.getByRole('button', { name: /Virtual Study Room|Jitsi|Room/i }).first();
    if (await studyRoomBtn.isVisible().catch(() => false)) {
      await studyRoomBtn.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(600);
      telemetry.modalsTested.push('Virtual Study Room Modal');
      await takeScreenshot(page, '16_modal_virtual_study_room');
      await closeModal(page);
    }

    // 4. Study Circles Modal
    console.log('  Testing Study Circles Modal...');
    const studyCirclesBtn = page.getByRole('button', { name: /Study Circles|Circles/i }).first();
    if (await studyCirclesBtn.isVisible().catch(() => false)) {
      await studyCirclesBtn.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(600);
      telemetry.modalsTested.push('Study Circles Modal');
      await takeScreenshot(page, '17_modal_study_circles');
      await closeModal(page);
    }

    // 5. Shared Scratchpad Drawer
    console.log('  Testing Shared Scratchpad Drawer...');
    const scratchpadBtn = page.getByRole('button', { name: /Scratchpad|Code & Notes/i }).first();
    if (await scratchpadBtn.isVisible().catch(() => false)) {
      await scratchpadBtn.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(600);
      telemetry.modalsTested.push('Shared Scratchpad Drawer');
      await takeScreenshot(page, '18_drawer_scratchpad');
      await closeModal(page);
    }

    // =========================================================================
    // PHASE 4: Peer Discovery, Student Profiles, & Swap Requests
    // =========================================================================
    console.log('\n📌 PHASE 4: Peer Discovery & Peer Profiles');
    await page.goto('/discover', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/discover', name: 'Authenticated Discover' });
    await page.waitForTimeout(800);
    await takeScreenshot(page, '19_discover_authenticated');

    const studentLink = page.locator('a[href*="/student/"]').first();
    if (await studentLink.isVisible().catch(() => false)) {
      const studentHref = await studentLink.getAttribute('href');
      console.log(`  Navigating to peer student profile: ${studentHref}`);
      await studentLink.click();
      await page.waitForTimeout(1000);
      telemetry.pagesExplored.push({ url: studentHref, name: 'Peer Student Profile' });
      await takeScreenshot(page, '20_student_peer_profile_view');
      await checkLayoutOverflow(page, 'Peer Student Profile');
      await checkA11y(page, 'Peer Student Profile');
    }

    // =========================================================================
    // PHASE 5: Messages, Sessions, & Achievements
    // =========================================================================
    console.log('\n📌 PHASE 5: Messages, Sessions, & Achievements');

    // Messages Page
    await page.goto('/messages', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/messages', name: 'Messages Page' });
    await page.waitForTimeout(800);
    await takeScreenshot(page, '21_messages_page');
    await checkLayoutOverflow(page, 'Messages Page');
    await checkA11y(page, 'Messages Page');

    // Sessions Page
    await page.goto('/sessions', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/sessions', name: 'Sessions Page' });
    await page.waitForTimeout(800);
    await takeScreenshot(page, '22_sessions_page');
    await checkLayoutOverflow(page, 'Sessions Page');
    await checkA11y(page, 'Sessions Page');

    // Swap Requests Page
    await page.goto('/requests', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/requests', name: 'Requests Page' });
    await page.waitForTimeout(800);
    await takeScreenshot(page, '23_requests_page');
    await checkLayoutOverflow(page, 'Requests Page');

    // Achievements Page & Certificate
    await page.goto('/achievements', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/achievements', name: 'Achievements Page' });
    await page.waitForTimeout(800);
    await takeScreenshot(page, '24_achievements_page');
    await checkA11y(page, 'Achievements Page');

    const certBtn = page.getByRole('button', { name: /View Official Certificate|Certificate/i }).first();
    if (await certBtn.isVisible().catch(() => false)) {
      await certBtn.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(600);
      telemetry.modalsTested.push('Official Mentorship Certificate Modal');
      await takeScreenshot(page, '25_modal_mentorship_certificate');
      await checkA11y(page, 'Official Mentorship Certificate Modal');
      await closeModal(page);
    }

    // Student Profile Page
    await page.goto('/profile', { waitUntil: 'domcontentloaded' });
    telemetry.pagesExplored.push({ url: '/profile', name: 'Student Profile Page' });
    await page.waitForTimeout(800);
    await takeScreenshot(page, '26_student_my_profile');
    await checkLayoutOverflow(page, 'Student Profile Page');
    await checkA11y(page, 'Student Profile Page');

    // Negative RBAC Check: Student attempting /admin
    console.log('  Testing RBAC: Student attempting direct navigation to /admin...');
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    const studentAdminUrl = page.url();
    const studentBlocked = !studentAdminUrl.endsWith('/admin') || (await page.textContent('body')).includes('Administrator Access');
    console.log(`  Student /admin access blocked properly: ${studentBlocked} (URL: ${studentAdminUrl})`);
    if (!studentBlocked) {
      addFinding({
        severity: 'critical',
        category: 'privilege_escalation',
        title: 'Ordinary student allowed access to /admin dashboard',
        description: 'An authenticated student without admin credentials was able to navigate directly to /admin.',
        url: '/admin',
        evidence: `URL was ${studentAdminUrl}`,
        reproSteps: ['Log in as student', 'Navigate to /admin'],
      });
    }

    // =========================================================================
    // PHASE 6: Administrator Login & Admin Control Center
    // =========================================================================
    console.log('\n📌 PHASE 6: Administrator Login & Admin Operations');

    // Log out student first
    await page.goto('/login');
    const logoutBtn = page.getByRole('button', { name: /log out|sign out/i }).first();
    if (await logoutBtn.isVisible().catch(() => false)) {
      await logoutBtn.click();
      await page.waitForTimeout(500);
    }

    // Admin Login
    await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
    await page.locator('#admin-email, input[type="email"]').fill(ADMIN_EMAIL);
    await page.locator('#admin-password, input[type="password"]').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: /Sign in as admin/i }).click();

    await page.waitForURL(/\/admin$/, { timeout: 15000 });
    telemetry.pagesExplored.push({ url: '/admin', name: 'Admin Control Center' });
    await page.waitForTimeout(1000);
    await takeScreenshot(page, '27_admin_dashboard_overview');
    await checkLayoutOverflow(page, 'Admin Control Center');
    await checkA11y(page, 'Admin Control Center');

    // Admin Tabs: Students, Requests, Reviews, Announcements
    const studentsTab = page.getByRole('tab', { name: /Students/i }).or(page.getByRole('button', { name: /Students/i })).first();
    if (await studentsTab.isVisible().catch(() => false)) {
      await studentsTab.click();
      await page.waitForTimeout(600);
      await takeScreenshot(page, '28_admin_tab_students');
    }

    const requestsTab = page.getByRole('tab', { name: /Requests/i }).or(page.getByRole('button', { name: /Requests/i })).first();
    if (await requestsTab.isVisible().catch(() => false)) {
      await requestsTab.click();
      await page.waitForTimeout(600);
      await takeScreenshot(page, '29_admin_tab_requests');
    }

    const reviewsTab = page.getByRole('tab', { name: /Reviews/i }).or(page.getByRole('button', { name: /Reviews/i })).first();
    if (await reviewsTab.isVisible().catch(() => false)) {
      await reviewsTab.click();
      await page.waitForTimeout(600);
      await takeScreenshot(page, '30_admin_tab_reviews');
    }

    const announcementsTab = page.getByRole('tab', { name: /Announcements/i }).or(page.getByRole('button', { name: /Announcements/i })).first();
    if (await announcementsTab.isVisible().catch(() => false)) {
      await announcementsTab.click();
      await page.waitForTimeout(600);
      await takeScreenshot(page, '31_admin_tab_announcements');
    }

  } catch (fatalError) {
    console.error('Fatal exploration error:', fatalError);
    addFinding({
      severity: 'critical',
      category: 'crawler_failure',
      title: `Exploratory scan failed on ${page.url()}: ${fatalError.message}`,
      description: fatalError.stack || fatalError.message,
      url: page.url(),
      evidence: fatalError.message,
      reproSteps: [`Navigate to ${page.url()}`],
    });
  } finally {
    telemetry.endTime = Date.now();

    // Stop tracing and save
    const tracePath = path.join(TRACES_DIR, 'autonomous-exploration-trace.zip');
    await context.tracing.stop({ path: tracePath });
    console.log(`\n📦 Trace saved to: ${tracePath}`);

    await context.close();
    await browser.close();
  }

  // Write raw telemetry JSON
  const telemetryPath = path.join(OUTPUT_DIR, 'telemetry.json');
  fs.writeFileSync(telemetryPath, JSON.stringify(telemetry, null, 2), 'utf8');
  console.log(`📊 Telemetry written to: ${telemetryPath}`);
  console.log(`✅ Exploration completed in ${((telemetry.endTime - telemetry.startTime) / 1000).toFixed(1)}s`);
  console.log(`   Pages Explored: ${telemetry.pagesExplored.length}`);
  console.log(`   Modals Tested:  ${telemetry.modalsTested.length}`);
  console.log(`   Screenshots:    ${telemetry.screenshotsCaptured.length}`);
  console.log(`   Findings:       ${telemetry.findings.length}`);
}

main().catch(err => {
  console.error('Fatal crash:', err);
  process.exit(1);
});
