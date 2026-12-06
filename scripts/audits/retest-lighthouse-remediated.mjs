/**
 * Lighthouse Retest on Remediated & Code-Split Build
 */
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PREVIEW_PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;
const OUTPUT_DIR = path.resolve('./audit-results/lighthouse-remediated');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

process.env.CHROME_PATH = 'C:\\Users\\nitish\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';

function startPreview() {
  return new Promise((resolve) => {
    const proc = spawn('npx.cmd', ['vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort'], {
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    setTimeout(() => resolve(proc), 3500);
  });
}

async function run() {
  const server = await startPreview();
  const summary = [];

  const targets = [
    { name: 'Home', path: '/' },
    { name: 'Login', path: '/login' },
  ];

  try {
    for (const t of targets) {
      for (const preset of ['mobile', 'desktop']) {
        const fullUrl = `${BASE_URL}${t.path}`;
        const prefix = `${t.name.toLowerCase()}-${preset}`;
        const jsonPath = path.join(OUTPUT_DIR, `${prefix}.report.json`);

        const flags = [
          `"${fullUrl}"`,
          `--output=json,html`,
          `--output-path="${path.join(OUTPUT_DIR, prefix)}"`,
          `--chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage --disable-gpu"`,
          `--quiet`,
          preset === 'desktop' ? `--preset=desktop` : '',
        ].filter(Boolean).join(' ');

        console.log(`[LIGHTHOUSE-RETEST] Auditing ${t.name} (${preset})...`);
        try {
          execSync(`npx lighthouse ${flags}`, { stdio: 'inherit', timeout: 90000 });

          if (fs.existsSync(jsonPath)) {
            const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
            const cats = raw.categories || {};
            const audits = raw.audits || {};

            const item = {
              name: t.name,
              preset,
              scores: {
                performance: Math.round((cats.performance?.score ?? 0) * 100),
                accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
                bestPractices: Math.round((cats['best-practices']?.score ?? 0) * 100),
                seo: Math.round((cats.seo?.score ?? 0) * 100),
              },
              fcp: audits['first-contentful-paint']?.displayValue,
              lcp: audits['largest-contentful-paint']?.displayValue,
              tbt: audits['total-blocking-time']?.displayValue,
              cls: audits['cumulative-layout-shift']?.displayValue,
            };
            summary.push(item);
            console.log(`  -> ${t.name} (${preset}): Perf=${item.scores.performance}, A11y=${item.scores.accessibility}, BP=${item.scores.bestPractices}, SEO=${item.scores.seo} | LCP=${item.lcp}`);
          }
        } catch (err) {
          console.error(`  [ERROR] Failed on ${t.name} (${preset}):`, err.message);
        }
      }
    }
  } finally {
    server.kill();
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'remediated-summary.json'), JSON.stringify(summary, null, 2));
  console.log(`\n[COMPLETE] Lighthouse Retest complete. Saved to ${OUTPUT_DIR}/remediated-summary.json`);
}

run().catch(console.error);
