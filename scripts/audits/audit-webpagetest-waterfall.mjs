/**
 * WebPageTest-style Network Waterfall and Timing Analyzer
 * Uses Chromium DevTools Protocol (CDP) & Navigation Timing API
 * to measure DNS, TLS, TTFB, Download, Content Types, Asset Sizes, and Waterfall
 * on https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app
 */

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const TARGET_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const OUTPUT_DIR = path.resolve('./audit-results/webpagetest');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function run() {
  console.log(`[WEBPAGETEST] Starting Network Waterfall & Timing Audit for ${TARGET_URL}...`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 SkillSwapAudit/1.0',
  });

  const page = await context.newPage();

  // Track network requests and timings
  const networkRequests = [];
  const client = await context.newCDPSession(page);
  await client.send('Network.enable');

  client.on('Network.requestWillBeSent', (e) => {
    networkRequests.push({
      requestId: e.requestId,
      url: e.request.url,
      method: e.request.method,
      headers: e.request.headers,
      timestamp: e.timestamp,
      wallTime: e.wallTime,
      initiator: e.initiator,
    });
  });

  client.on('Network.responseReceived', (e) => {
    const req = networkRequests.find(r => r.requestId === e.requestId);
    if (req) {
      req.response = {
        status: e.response.status,
        statusText: e.response.statusText,
        headers: e.response.headers,
        mimeType: e.response.mimeType,
        timing: e.response.timing,
        securityDetails: e.response.securityDetails,
        encodedDataLength: e.response.encodedDataLength,
      };
    }
  });

  client.on('Network.loadingFinished', (e) => {
    const req = networkRequests.find(r => r.requestId === e.requestId);
    if (req) {
      req.encodedDataLength = e.encodedDataLength;
      req.finishedTimestamp = e.timestamp;
    }
  });

  // Navigate
  const navStart = Date.now();
  await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 45000 });
  const navEnd = Date.now();

  // Collect Navigation Timing & Resource Timing from Performance API
  const performanceData = await page.evaluate(() => {
    const navEntries = performance.getEntriesByType('navigation');
    const nav = navEntries.length > 0 ? navEntries[0] : null;

    const paintEntries = performance.getEntriesByType('paint');
    const fcp = paintEntries.find(p => p.name === 'first-contentful-paint')?.startTime || null;

    const resources = performance.getEntriesByType('resource').map(r => ({
      name: r.name,
      initiatorType: r.initiatorType,
      transferSize: r.transferSize,
      encodedBodySize: r.encodedBodySize,
      decodedBodySize: r.decodedBodySize,
      duration: Math.round(r.duration * 100) / 100,
      startTime: Math.round(r.startTime * 100) / 100,
      responseEnd: Math.round(r.responseEnd * 100) / 100,
    }));

    return {
      navigation: nav ? {
        dnsLookupTime: Math.round((nav.domainLookupEnd - nav.domainLookupStart) * 100) / 100,
        tcpConnectTime: Math.round((nav.connectEnd - nav.connectStart) * 100) / 100,
        tlsHandshakeTime: nav.secureConnectionStart ? Math.round((nav.connectEnd - nav.secureConnectionStart) * 100) / 100 : 0,
        ttfb: Math.round((nav.responseStart - nav.requestStart) * 100) / 100,
        downloadTime: Math.round((nav.responseEnd - nav.responseStart) * 100) / 100,
        domInteractive: Math.round(nav.domInteractive * 100) / 100,
        domContentLoaded: Math.round(nav.domContentLoadedEventEnd * 100) / 100,
        domComplete: Math.round(nav.domComplete * 100) / 100,
        loadEvent: Math.round(nav.loadEventEnd * 100) / 100,
        transferSize: nav.transferSize,
      } : null,
      firstContentfulPaint: fcp ? Math.round(fcp * 100) / 100 : null,
      resources,
    };
  });

  await browser.close();

  // Aggregate analysis
  const totalRequests = networkRequests.length;
  let totalBytes = 0;
  const mimeBreakdown = {};
  const slowRequests = [];

  for (const req of networkRequests) {
    const bytes = req.encodedDataLength || req.response?.encodedDataLength || 0;
    totalBytes += bytes;
    const mime = req.response?.mimeType || 'unknown';
    mimeBreakdown[mime] = (mimeBreakdown[mime] || 0) + bytes;

    const duration = req.finishedTimestamp && req.timestamp ? Math.round((req.finishedTimestamp - req.timestamp) * 1000) : 0;
    if (duration > 300 || bytes > 100000) {
      slowRequests.push({
        url: req.url.split('?')[0],
        mime,
        status: req.response?.status,
        durationMs: duration,
        sizeKb: Math.round(bytes / 1024 * 10) / 10,
      });
    }
  }

  slowRequests.sort((a, b) => b.durationMs - a.durationMs);

  const report = {
    timestamp: new Date().toISOString(),
    targetUrl: TARGET_URL,
    totalDurationMs: navEnd - navStart,
    connectionTimings: performanceData.navigation,
    firstContentfulPaintMs: performanceData.firstContentfulPaint,
    requestSummary: {
      totalRequests,
      totalBytes,
      totalKilobytes: Math.round(totalBytes / 1024 * 10) / 10,
      mimeBreakdownBytes: mimeBreakdown,
    },
    slowestResources: slowRequests.slice(0, 10),
    waterfall: networkRequests.map(r => ({
      url: r.url.split('?')[0],
      method: r.method,
      status: r.response?.status,
      mimeType: r.response?.mimeType,
      sizeBytes: r.encodedDataLength || r.response?.encodedDataLength || 0,
      timing: r.response?.timing,
    })),
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, 'webpagetest-waterfall.json'), JSON.stringify(report, null, 2));
  console.log(`[SUCCESS] WebPageTest waterfall saved to ${OUTPUT_DIR}/webpagetest-waterfall.json`);
  console.log(`  -> Total Requests: ${totalRequests}, Total Transferred: ${report.requestSummary.totalKilobytes} KB`);
  console.log(`  -> TTFB: ${performanceData.navigation?.ttfb} ms, DOM Complete: ${performanceData.navigation?.domComplete} ms, FCP: ${performanceData.firstContentfulPaint} ms`);
}

run().catch(console.error);
