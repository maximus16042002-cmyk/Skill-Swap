/**
 * Google PageSpeed Insights Audit Runner
 * Fetches mobile and desktop audits for public staging routes via PageSpeed Insights API
 */

import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const ROUTES = [
  { name: 'Home', path: '/' },
  { name: 'Login', path: '/login' },
  { name: 'Register', path: '/register' },
  { name: 'Discover', path: '/discover' },
];

const OUTPUT_DIR = path.resolve('./audit-results/pagespeed');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function fetchPsi(url, strategy) {
  const psiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=${strategy}&category=performance&category=accessibility&category=best-practices&category=seo`;
  console.log(`[PSI] Requesting ${strategy.toUpperCase()} for ${url}...`);

  const resp = await fetch(psiUrl, {
    headers: { 'User-Agent': 'SkillSwap-External-Audit/1.0' },
  });

  if (!resp.ok) {
    const errorText = await resp.text();
    throw new Error(`PSI API responded with HTTP ${resp.status}: ${errorText.slice(0, 300)}`);
  }

  return await resp.json();
}

function extractAuditMetrics(data) {
  const lighthouse = data.lighthouseResult;
  const categories = lighthouse?.categories || {};
  const audits = lighthouse?.audits || {};

  const perfScore = Math.round((categories['performance']?.score ?? 0) * 100);
  const a11yScore = Math.round((categories['accessibility']?.score ?? 0) * 100);
  const bpScore = Math.round((categories['best-practices']?.score ?? 0) * 100);
  const seoScore = Math.round((categories['seo']?.score ?? 0) * 100);

  const fcp = audits['first-contentful-paint']?.displayValue || audits['first-contentful-paint']?.numericValue;
  const lcp = audits['largest-contentful-paint']?.displayValue || audits['largest-contentful-paint']?.numericValue;
  const tbt = audits['total-blocking-time']?.displayValue || audits['total-blocking-time']?.numericValue;
  const cls = audits['cumulative-layout-shift']?.displayValue || audits['cumulative-layout-shift']?.numericValue;
  const speedIndex = audits['speed-index']?.displayValue || audits['speed-index']?.numericValue;

  // Diagnostics & Opportunities
  const opportunities = [];
  const oppIds = [
    'render-blocking-resources',
    'unused-javascript',
    'unused-css-rules',
    'unminified-javascript',
    'unminified-css',
    'efficient-animated-content',
    'offscreen-images',
    'total-byte-weight',
    'modern-image-formats',
    'uses-text-compression',
    'font-display',
  ];

  for (const id of oppIds) {
    if (audits[id] && audits[id].score !== null && audits[id].score < 1) {
      opportunities.push({
        id,
        title: audits[id].title,
        displayValue: audits[id].displayValue || '',
        score: audits[id].score,
        details: audits[id].details?.items?.slice(0, 3) || [],
      });
    }
  }

  // Field Data (Chrome UX Report) if available
  const loadingExperience = data.loadingExperience?.metrics || null;
  const hasCrux = Boolean(loadingExperience && Object.keys(loadingExperience).length > 0);

  return {
    scores: {
      performance: perfScore,
      accessibility: a11yScore,
      bestPractices: bpScore,
      seo: seoScore,
    },
    metrics: {
      firstContentfulPaint: fcp,
      largestContentfulPaint: lcp,
      totalBlockingTime: tbt,
      cumulativeLayoutShift: cls,
      speedIndex,
    },
    opportunities,
    hasCrux,
    fieldData: loadingExperience,
    rawAudits: {
      unusedJs: audits['unused-javascript']?.displayValue,
      renderBlocking: audits['render-blocking-resources']?.displayValue,
      totalBytes: audits['total-byte-weight']?.displayValue,
      fontDisplay: audits['font-display']?.score,
    },
  };
}

async function run() {
  const summary = [];

  for (const route of ROUTES) {
    const fullUrl = `${BASE_URL}${route.path}`;

    for (const strategy of ['mobile', 'desktop']) {
      try {
        const rawData = await fetchPsi(fullUrl, strategy);
        const metrics = extractAuditMetrics(rawData);

        const filename = `${route.name.toLowerCase()}-${strategy}.json`;
        fs.writeFileSync(path.join(OUTPUT_DIR, filename), JSON.stringify(rawData, null, 2));

        const resultEntry = {
          route: route.name,
          path: route.path,
          url: fullUrl,
          strategy,
          ...metrics,
        };

        summary.push(resultEntry);
        console.log(`  -> ${route.name} (${strategy}): Perf=${metrics.scores.performance}, A11y=${metrics.scores.accessibility}, BP=${metrics.scores.bestPractices}, SEO=${metrics.scores.seo} | LCP=${metrics.metrics.largestContentfulPaint}, TBT=${metrics.metrics.totalBlockingTime}, CLS=${metrics.metrics.cumulativeLayoutShift}`);
      } catch (err) {
        console.error(`  [ERROR] Failed PSI for ${route.name} (${strategy}):`, err.message);
        summary.push({
          route: route.name,
          path: route.path,
          url: fullUrl,
          strategy,
          error: err.message,
        });
      }

      // Small delay between calls to respect rate limits
      await new Promise(r => setTimeout(r, 2000));
    }
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(`\n[SUCCESS] PageSpeed Insights audit complete. Saved to ${OUTPUT_DIR}/summary.json`);
}

run().catch(console.error);
