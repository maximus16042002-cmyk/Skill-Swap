/**
 * Lighthouse Audit Runner for Skill Swap Live Staging
 * Executes Lighthouse audits for Mobile & Desktop across public staging routes
 * Saves JSON and HTML reports and aggregates telemetry
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Set Chromium binary path from Playwright
const CHROME_PATH = 'C:\\Users\\nitish\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
process.env.CHROME_PATH = CHROME_PATH;

const BASE_URL = process.env.AUDIT_BASE_URL || 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const ROUTES = [
  { name: 'Home', path: '/' },
  { name: 'Login', path: '/login' },
  { name: 'Register', path: '/register' },
  { name: 'Discover', path: '/discover' },
];

const OUTPUT_DIR = path.resolve('./audit-results/lighthouse');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const summary = [];

for (const route of ROUTES) {
  const fullUrl = `${BASE_URL}${route.path}`;

  for (const preset of ['mobile', 'desktop']) {
    console.log(`\n============================================================`);
    console.log(`[LIGHTHOUSE] Auditing ${route.name} (${preset}): ${fullUrl}`);
    console.log(`============================================================`);

    const filePrefix = `${route.name.toLowerCase()}-${preset}`;
    const jsonPath = path.join(OUTPUT_DIR, `${filePrefix}.json`);
    const htmlPath = path.join(OUTPUT_DIR, `${filePrefix}.html`);

    const flags = [
      `"${fullUrl}"`,
      `--output=json,html`,
      `--output-path="${path.join(OUTPUT_DIR, filePrefix)}"`,
      `--chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage --disable-gpu"`,
      `--quiet`,
      preset === 'desktop' ? `--preset=desktop` : '',
    ].filter(Boolean).join(' ');

    const cmd = `npx lighthouse ${flags}`;

    try {
      execSync(cmd, { stdio: 'inherit', timeout: 90000 });

      // Rename output files if lighthouse added suffixes or check
      let actualJsonPath = jsonPath;
      if (!fs.existsSync(actualJsonPath)) {
        const reportJson = path.join(OUTPUT_DIR, `${filePrefix}.report.json`);
        if (fs.existsSync(reportJson)) actualJsonPath = reportJson;
      }

      if (fs.existsSync(actualJsonPath)) {
        const rawJson = JSON.parse(fs.readFileSync(actualJsonPath, 'utf8'));
        const cats = rawJson.categories || {};
        const audits = rawJson.audits || {};

        const resultEntry = {
          route: route.name,
          path: route.path,
          url: fullUrl,
          preset,
          scores: {
            performance: Math.round((cats.performance?.score ?? 0) * 100),
            accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
            bestPractices: Math.round((cats['best-practices']?.score ?? 0) * 100),
            seo: Math.round((cats.seo?.score ?? 0) * 100),
          },
          metrics: {
            fcp: audits['first-contentful-paint']?.displayValue,
            lcp: audits['largest-contentful-paint']?.displayValue,
            tbt: audits['total-blocking-time']?.displayValue,
            cls: audits['cumulative-layout-shift']?.displayValue,
            speedIndex: audits['speed-index']?.displayValue,
          },
          opportunities: Object.keys(audits)
            .filter(k => audits[k].details?.type === 'opportunity' && audits[k].score !== null && audits[k].score < 1)
            .map(k => ({
              id: k,
              title: audits[k].title,
              displayValue: audits[k].displayValue || '',
              score: audits[k].score,
            })),
          jsonReport: path.relative('.', actualJsonPath),
        };

        summary.push(resultEntry);
        console.log(`[RESULT] ${route.name} (${preset}): Perf=${resultEntry.scores.performance}, A11y=${resultEntry.scores.accessibility}, BP=${resultEntry.scores.bestPractices}, SEO=${resultEntry.scores.seo}`);
        console.log(`         FCP=${resultEntry.metrics.fcp}, LCP=${resultEntry.metrics.lcp}, TBT=${resultEntry.metrics.tbt}, CLS=${resultEntry.metrics.cls}`);
      }
    } catch (err) {
      console.error(`[ERROR] Lighthouse failed on ${route.name} (${preset}):`, err.message);
      summary.push({
        route: route.name,
        path: route.path,
        url: fullUrl,
        preset,
        error: err.message,
      });
    }
  }
}

fs.writeFileSync(path.join(OUTPUT_DIR, 'lighthouse-summary.json'), JSON.stringify(summary, null, 2));
console.log(`\n[COMPLETE] All Lighthouse audits finished. Summary saved to ${OUTPUT_DIR}/lighthouse-summary.json`);
