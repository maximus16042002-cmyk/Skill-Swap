/**
 * Security Headers and TLS Configuration Auditor
 * Inspects TLS certificates, protocol negotiation, and HTTP security response headers
 * for https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app
 */

import tls from 'node:tls';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';

const HOSTNAME = 'skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const PORT = 443;
const OUTPUT_DIR = path.resolve('./audit-results/security-tls');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function checkTls() {
  return new Promise((resolve, reject) => {
    const options = {
      host: HOSTNAME,
      port: PORT,
      servername: HOSTNAME,
      rejectUnauthorized: true,
      ALPNProtocols: ['h2', 'http/1.1'],
    };

    const socket = tls.connect(options, () => {
      const cert = socket.getPeerCertificate(true);
      const cipher = socket.getCipher();
      const protocol = socket.getProtocol();
      const alpn = socket.alpnProtocol;
      const authorized = socket.authorized;
      const authorizationError = socket.authorizationError;

      socket.end();

      resolve({
        authorized,
        authorizationError,
        protocol,
        cipher,
        alpn,
        subject: cert.subject,
        issuer: cert.issuer,
        validFrom: cert.valid_from,
        validTo: cert.valid_to,
        daysRemaining: Math.round((new Date(cert.valid_to) - Date.now()) / (1000 * 60 * 60 * 24)),
        serialNumber: cert.serialNumber,
        fingerprint256: cert.fingerprint256,
        subjectAltNames: cert.subjectaltname,
      });
    });

    socket.on('error', reject);
    socket.setTimeout(10000, () => {
      socket.destroy();
      reject(new Error('TLS connection timed out'));
    });
  });
}

function checkHttpHeaders() {
  return new Promise((resolve, reject) => {
    const req = https.request(
      `https://${HOSTNAME}/`,
      { method: 'GET', headers: { 'User-Agent': 'SkillSwap-Audit/1.0' } },
      (res) => {
        const headers = res.headers;
        res.resume(); // consume response body

        const results = {
          statusCode: res.statusCode,
          headers,
          evaluation: {
            contentSecurityPolicy: {
              present: Boolean(headers['content-security-policy']),
              value: headers['content-security-policy'] || null,
              directives: {},
            },
            strictTransportSecurity: {
              present: Boolean(headers['strict-transport-security']),
              value: headers['strict-transport-security'] || null,
              preload: headers['strict-transport-security']?.includes('preload') ?? false,
              includeSubDomains: headers['strict-transport-security']?.includes('includeSubDomains') ?? false,
            },
            xContentTypeOptions: {
              present: Boolean(headers['x-content-type-options']),
              value: headers['x-content-type-options'] || null,
              valid: headers['x-content-type-options'] === 'nosniff',
            },
            xFrameOptions: {
              present: Boolean(headers['x-frame-options']),
              value: headers['x-frame-options'] || null,
              valid: ['DENY', 'SAMEORIGIN'].includes(headers['x-frame-options']?.toUpperCase()),
            },
            referrerPolicy: {
              present: Boolean(headers['referrer-policy']),
              value: headers['referrer-policy'] || null,
              strict: headers['referrer-policy']?.includes('strict-origin') ?? false,
            },
            permissionsPolicy: {
              present: Boolean(headers['permissions-policy']),
              value: headers['permissions-policy'] || null,
            },
            xRobotsTag: {
              present: Boolean(headers['x-robots-tag']),
              value: headers['x-robots-tag'] || null,
              isNoIndex: headers['x-robots-tag']?.includes('noindex') ?? false,
            },
            cacheControl: {
              present: Boolean(headers['cache-control']),
              value: headers['cache-control'] || null,
            },
            server: {
              disclosed: Boolean(headers['server']),
              value: headers['server'] || null,
            },
          },
        };

        if (headers['content-security-policy']) {
          const parts = headers['content-security-policy'].split(';');
          for (const p of parts) {
            const trimmed = p.trim();
            if (trimmed) {
              const [dir, ...vals] = trimmed.split(/\s+/);
              results.evaluation.contentSecurityPolicy.directives[dir] = vals.join(' ');
            }
          }
        }

        resolve(results);
      }
    );

    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('HTTP request timed out'));
    });
    req.end();
  });
}

async function run() {
  console.log(`[AUDIT] Starting Security Headers and TLS Analysis for ${HOSTNAME}...`);
  try {
    const tlsInfo = await checkTls();
    console.log(`  -> TLS: Protocol=${tlsInfo.protocol}, Cipher=${tlsInfo.cipher.name}, Valid until=${tlsInfo.validTo} (${tlsInfo.daysRemaining} days left)`);

    const httpInfo = await checkHttpHeaders();
    console.log(`  -> HTTP Headers: Status=${httpInfo.statusCode}`);
    console.log(`     CSP: ${httpInfo.evaluation.contentSecurityPolicy.present ? 'PASS' : 'MISSING'}`);
    console.log(`     HSTS: ${httpInfo.evaluation.strictTransportSecurity.present ? 'PASS' : 'MISSING'}`);
    console.log(`     X-Content-Type-Options: ${httpInfo.evaluation.xContentTypeOptions.present ? 'PASS' : 'MISSING'}`);
    console.log(`     X-Frame-Options: ${httpInfo.evaluation.xFrameOptions.present ? 'PASS' : 'MISSING'}`);
    console.log(`     Referrer-Policy: ${httpInfo.evaluation.referrerPolicy.present ? 'PASS' : 'MISSING'}`);
    console.log(`     Permissions-Policy: ${httpInfo.evaluation.permissionsPolicy.present ? 'PASS' : 'MISSING'}`);
    console.log(`     X-Robots-Tag: ${httpInfo.evaluation.xRobotsTag.present ? 'PASS' : 'MISSING'}`);

    const report = {
      timestamp: new Date().toISOString(),
      target: `https://${HOSTNAME}`,
      hostname: HOSTNAME,
      tls: tlsInfo,
      http: httpInfo,
    };

    fs.writeFileSync(path.join(OUTPUT_DIR, 'security-headers-tls-report.json'), JSON.stringify(report, null, 2));
    console.log(`\n[SUCCESS] TLS & Security Headers report saved to ${OUTPUT_DIR}/security-headers-tls-report.json`);
  } catch (err) {
    console.error('[ERROR] Failed security/TLS audit:', err);
  }
}

run();
