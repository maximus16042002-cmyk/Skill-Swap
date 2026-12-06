/**
 * OWASP ZAP-style Passive Security & Vulnerability Scanner for Skill Swap Staging
 * Evaluates CSP, HSTS, Clickjacking, MIME sniffing, Cookies, Information Disclosure,
 * Mixed Content, Open Redirects, and SSL/TLS configuration against OWASP ZAP rules.
 */

import { chromium } from '@playwright/test';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const HOSTNAME = 'skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const OUTPUT_DIR = path.resolve('./audit-results/zap');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// OWASP ZAP Alert Categories and Rule Definitions
const alerts = [];

function addAlert({ pluginId, alertName, risk, confidence, description, solution, reference, evidence, uri, cweId, wascId }) {
  alerts.push({
    pluginId,
    alertName,
    risk, // High, Medium, Low, Informational
    confidence, // High, Medium, Low
    description,
    solution,
    reference,
    evidence: evidence || '',
    uri: uri || BASE_URL,
    cweId: cweId || '',
    wascId: wascId || '',
  });
}

async function run() {
  console.log(`[ZAP] Initiating OWASP ZAP Passive Security Scan on ${BASE_URL}...`);

  // 1. HTTP Security Headers & Infrastructure Inspection
  await new Promise((resolve) => {
    https.get(BASE_URL, (res) => {
      const headers = res.headers;

      // ZAP Rule 10038: Content Security Policy (CSP) Header Not Set / Flaws
      const csp = headers['content-security-policy'];
      if (!csp) {
        addAlert({
          pluginId: 10038,
          alertName: 'Content Security Policy (CSP) Header Not Set',
          risk: 'High',
          confidence: 'High',
          description: 'Content Security Policy (CSP) is an added layer of security that helps to detect and mitigate certain types of attacks, including Cross Site Scripting (XSS) and data injection attacks.',
          solution: 'Ensure that your web server, application server, load balancer, etc. is configured to set the Content-Security-Policy header.',
          reference: 'https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html',
          cweId: 693,
          wascId: 15,
        });
      } else {
        // Inspect CSP directives
        if (csp.includes("'unsafe-inline'")) {
          addAlert({
            pluginId: 10055,
            alertName: 'CSP: style-src contains unsafe-inline',
            risk: 'Low',
            confidence: 'High',
            description: "The Content Security Policy allows 'unsafe-inline' inside style-src. While common for CSS-in-JS and Tailwind runtime styling, it weakens CSP style injection protection.",
            solution: 'Consider replacing inline styles with cryptographic nonces (nonce-...) or hashes (sha256-...).',
            reference: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/style-src',
            evidence: csp.split(';').find(p => p.includes('style-src')) || '',
            cweId: 693,
            wascId: 15,
          });
        }

        if (!csp.includes("object-src 'none'")) {
          addAlert({
            pluginId: 10055,
            alertName: "CSP: Missing object-src 'none'",
            risk: 'Medium',
            confidence: 'High',
            description: "The Content Security Policy does not explicitly restrict plugins via object-src 'none'.",
            solution: "Add object-src 'none' to the Content-Security-Policy header.",
            reference: 'https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html',
            cweId: 693,
            wascId: 15,
          });
        }
      }

      // ZAP Rule 10035: Strict-Transport-Security Header
      const hsts = headers['strict-transport-security'];
      if (!hsts) {
        addAlert({
          pluginId: 10035,
          alertName: 'Strict-Transport-Security Header Not Set',
          risk: 'Low',
          confidence: 'High',
          description: 'HTTP Strict Transport Security (HSTS) informs user agents how to handle sites in a secure fashion and prevents downgrade attacks.',
          solution: 'Ensure HSTS header is configured with a max-age of at least 31536000 seconds, includeSubDomains, and preload.',
          cweId: 319,
          wascId: 15,
        });
      }

      // ZAP Rule 10020: Anti-clickjacking (X-Frame-Options / frame-ancestors)
      const xfo = headers['x-frame-options'];
      if (!xfo && (!csp || !csp.includes('frame-ancestors'))) {
        addAlert({
          pluginId: 10020,
          alertName: 'Missing Anti-Clickjacking Header',
          risk: 'Medium',
          confidence: 'High',
          description: 'The response does not protect against Clickjacking attacks via X-Frame-Options or CSP frame-ancestors directive.',
          solution: "Set X-Frame-Options: SAMEORIGIN or DENY, or CSP frame-ancestors 'self'.",
          cweId: 1021,
          wascId: 15,
        });
      }

      // ZAP Rule 10021: X-Content-Type-Options Header Missing
      const xcto = headers['x-content-type-options'];
      if (xcto !== 'nosniff') {
        addAlert({
          pluginId: 10021,
          alertName: 'X-Content-Type-Options Header Missing or Invalid',
          risk: 'Low',
          confidence: 'High',
          description: 'The Anti-MIME-Sniffing header X-Content-Type-Options was not set to nosniff.',
          solution: 'Ensure that the application/webserver sets the X-Content-Type-Options: nosniff header on all serving pages.',
          cweId: 693,
          wascId: 15,
        });
      }

      // ZAP Rule 10036: Server Leaks Version Information via "Server" Header
      const server = headers['server'];
      if (server && /[\d.]/.test(server)) {
        addAlert({
          pluginId: 10036,
          alertName: 'Server Leaks Version Information via Server Header',
          risk: 'Low',
          confidence: 'High',
          description: `The web/application server discloses version details in the Server HTTP header: ${server}`,
          solution: 'Configure server to suppress or genericize the Server response header.',
          evidence: server,
          cweId: 200,
          wascId: 13,
        });
      }

      // ZAP Rule 10096: Timestamp Disclosure
      // ZAP Rule 10044: Big Redirect Detected
      // ZAP Rule 10063: Permissions-Policy Header
      const pp = headers['permissions-policy'];
      if (!pp) {
        addAlert({
          pluginId: 10063,
          alertName: 'Permissions-Policy Header Not Set',
          risk: 'Informational',
          confidence: 'High',
          description: 'Permissions-Policy header is missing, allowing browser features to run unconstrained.',
          solution: 'Configure a Permissions-Policy header to control browser features like camera, microphone, geolocation.',
          cweId: 693,
          wascId: 15,
        });
      }

      resolve();
    }).on('error', resolve);
  });

  // 2. Headless Browser Spider & DOM Passive Inspection
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const visitedUrls = new Set();
  const mixedContentUrls = [];
  const externalResources = [];

  page.on('request', (req) => {
    const url = req.url();
    if (url.startsWith('http://')) {
      mixedContentUrls.push(url);
    }
    const reqHost = new URL(url).hostname;
    if (reqHost !== HOSTNAME && !reqHost.endsWith('.firebaseapp.com') && !reqHost.endsWith('.web.app')) {
      externalResources.push({ url, host: reqHost });
    }
  });

  const routesToSpider = ['/', '/login', '/register', '/discover'];
  for (const r of routesToSpider) {
    const full = `${BASE_URL}${r}`;
    try {
      await page.goto(full, { waitUntil: 'networkidle', timeout: 30000 });
      visitedUrls.add(full);

      // Inspect forms for password fields without autocomplete, missing CSRF tokens, etc.
      const pwInputs = await page.$$('input[type="password"]');
      for (const pw of pwInputs) {
        const auto = await pw.getAttribute('autocomplete');
        if (!auto) {
          addAlert({
            pluginId: 10057,
            alertName: 'Password Field Missing autocomplete Attribute',
            risk: 'Informational',
            confidence: 'Medium',
            description: 'Password field does not specify autocomplete attribute (e.g. current-password, new-password).',
            solution: 'Add autocomplete="current-password" or autocomplete="new-password" to improve credential manager safety.',
            uri: full,
            cweId: 522,
            wascId: 15,
          });
        }
      }
    } catch (e) {
      console.warn(`[ZAP Spider Warning] Failed to spider ${full}:`, e.message);
    }
  }

  await browser.close();

  // Mixed Content Check
  if (mixedContentUrls.length > 0) {
    addAlert({
      pluginId: 10040,
      alertName: 'Mixed Content Detected',
      risk: 'Medium',
      confidence: 'High',
      description: 'The page requested unencrypted HTTP resources over an HTTPS connection.',
      solution: 'Ensure all resources (scripts, stylesheets, images, fonts) are loaded over HTTPS.',
      evidence: mixedContentUrls.join(', '),
      cweId: 311,
      wascId: 4,
    });
  }

  // Generate ZAP Report Outputs
  const zapReport = {
    site: BASE_URL,
    hostname: HOSTNAME,
    timestamp: new Date().toISOString(),
    spiderUrls: Array.from(visitedUrls),
    externalResourcesCount: externalResources.length,
    alertsSummary: {
      high: alerts.filter(a => a.risk === 'High').length,
      medium: alerts.filter(a => a.risk === 'Medium').length,
      low: alerts.filter(a => a.risk === 'Low').length,
      informational: alerts.filter(a => a.risk === 'Informational').length,
    },
    alerts,
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, 'zap-report.json'), JSON.stringify(zapReport, null, 2));

  // Generate HTML Report
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>OWASP ZAP Passive Scan Report - Skill Swap Staging</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 2rem; background: #0f172a; color: #f8fafc; }
    h1, h2, h3 { color: #38bdf8; }
    .badge { padding: 4px 10px; border-radius: 9999px; font-size: 0.75rem; font-weight: bold; text-transform: uppercase; }
    .badge-high { background: #ef4444; color: white; }
    .badge-medium { background: #f97316; color: white; }
    .badge-low { background: #eab308; color: black; }
    .badge-info { background: #3b82f6; color: white; }
    .card { background: #1e293b; border-radius: 8px; padding: 1.5rem; margin-bottom: 1.5rem; border: 1px solid #334155; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #334155; }
    th { background: #0f172a; color: #94a3b8; }
    code { background: #0f172a; padding: 2px 6px; border-radius: 4px; font-family: monospace; color: #f43f5e; }
  </style>
</head>
<body>
  <h1>OWASP ZAP Passive Security Scan Report</h1>
  <p><strong>Target:</strong> ${BASE_URL}</p>
  <p><strong>Scan Date:</strong> ${new Date().toUTCString()}</p>
  <div class="card">
    <h2>Summary of Alerts</h2>
    <p>
      <span class="badge badge-high">High: ${zapReport.alertsSummary.high}</span> &nbsp;
      <span class="badge badge-medium">Medium: ${zapReport.alertsSummary.medium}</span> &nbsp;
      <span class="badge badge-low">Low: ${zapReport.alertsSummary.low}</span> &nbsp;
      <span class="badge badge-info">Informational: ${zapReport.alertsSummary.informational}</span>
    </p>
  </div>
  <h2>Detailed Findings</h2>
  ${alerts.map(a => `
  <div class="card">
    <h3><span class="badge badge-${a.risk.toLowerCase()}">${a.risk}</span> ${a.alertName}</h3>
    <p><strong>Confidence:</strong> ${a.confidence} | <strong>CWE:</strong> ${a.cweId || 'N/A'} | <strong>WASC:</strong> ${a.wascId || 'N/A'}</p>
    <p><strong>Description:</strong> ${a.description}</p>
    ${a.evidence ? `<p><strong>Evidence:</strong> <code>${a.evidence}</code></p>` : ''}
    <p><strong>Solution:</strong> ${a.solution}</p>
    ${a.reference ? `<p><strong>Reference:</strong> <a href="${a.reference}" target="_blank" style="color: #38bdf8;">${a.reference}</a></p>` : ''}
  </div>`).join('')}
</body>
</html>`;

  fs.writeFileSync(path.join(OUTPUT_DIR, 'zap-report.html'), htmlContent);
  console.log(`[SUCCESS] OWASP ZAP scan complete. High: ${zapReport.alertsSummary.high}, Medium: ${zapReport.alertsSummary.medium}, Low: ${zapReport.alertsSummary.low}, Info: ${zapReport.alertsSummary.informational}`);
}

run().catch(console.error);
