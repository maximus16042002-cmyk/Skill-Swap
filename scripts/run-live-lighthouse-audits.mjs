/**
 * Live Lighthouse Audits Script against Live Firebase Staging URL
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME_PATH = 'C:\\Users\\nitish\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
process.env.CHROME_PATH = CHROME_PATH;

const BASE_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const ROUTES = [
  { name: 'Home', path: '/' },
  { name: 'Login', path: '/login' },
  { name: 'Register', path: '/register' },
  { name: 'Discover', path: '/discover' }
];

const OUTPUT_DIR = path.resolve('./audit-results/live-lighthouse');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

console.log('========================================================================');
console.log(`🚀 STARTING LIVE LIGHTHOUSE AUDITS ON: ${BASE_URL}`);
console.log('========================================================================\n');

const summary = [];

for (const route of ROUTES) {
  const fullUrl = `${BASE_URL}${route.path}`;

  for (const preset of ['mobile', 'desktop']) {
    console.log(`\n[LIGHTHOUSE] Auditing ${route.name} (${preset}): ${fullUrl}`);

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
          fcp: audits['first-contentful-paint']?.displayValue ?? 'N/A',
          lcp: audits['largest-contentful-paint']?.displayValue ?? 'N/A',
          tbt: audits['total-blocking-time']?.displayValue ?? 'N/A',
          cls: audits['cumulative-layout-shift']?.displayValue ?? 'N/A',
          speedIndex: audits['speed-index']?.displayValue ?? 'N/A',
        };

        console.log(`  -> Scores: Perf: ${resultEntry.scores.performance}, A11y: ${resultEntry.scores.accessibility}, BP: ${resultEntry.scores.bestPractices}, SEO: ${resultEntry.scores.seo}`);
        console.log(`     Metrics: FCP: ${resultEntry.fcp}, LCP: ${resultEntry.lcp}, TBT: ${resultEntry.tbt}, CLS: ${resultEntry.cls}`);

        summary.push(resultEntry);
      }
    } catch (err) {
      console.error(`  [ERROR] Lighthouse execution failed on ${route.name} (${preset}):`, err.message);
    }
  }
}

fs.writeFileSync(path.join(OUTPUT_DIR, 'live-lighthouse-summary.json'), JSON.stringify(summary, null, 2));
console.log(`\n[SUCCESS] Live Lighthouse audits complete. Summary saved to ${path.join(OUTPUT_DIR, 'live-lighthouse-summary.json')}`);
