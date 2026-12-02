/**
 * Retest WAVE Accessibility on Remediated Build
 */
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const PREVIEW_PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

function startPreview() {
  return new Promise((resolve) => {
    const proc = spawn('npx.cmd', ['vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort'], {
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    setTimeout(() => resolve(proc), 3000);
  });
}

async function run() {
  const server = await startPreview();
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  console.log('[WAVE-RETEST] Testing remediated pages for contrast and heading errors...');
  const routes = ['/', '/login', '/register'];

  for (const r of routes) {
    await page.goto(`${BASE_URL}${r}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const evaluation = await page.evaluate(() => {
      // Check contrast on all text elements
      function rgbToLuminance(r, g, b) {
        const a = [r, g, b].map(v => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
      }

      function parseColor(str) {
        if (!str || str === 'transparent') return null;
        const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (m) return { r: parseInt(m[1]), g: parseInt(m[2]), b: parseInt(m[3]), a: m[4] !== undefined ? parseFloat(m[4]) : 1 };
        return null;
      }

      function getContrast(c1, c2) {
        const l1 = rgbToLuminance(c1.r, c1.g, c1.b);
        const l2 = rgbToLuminance(c2.r, c2.g, c2.b);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }

      const contrastErrors = [];
      const textNodes = Array.from(document.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, a, button, label'));
      for (const el of textNodes.slice(0, 100)) {
        if (!el.innerText.trim() || el.children.length > 0) continue;
        const style = window.getComputedStyle(el);
        const fg = parseColor(style.color);
        let bg = parseColor(style.backgroundColor);
        let parent = el.parentElement;
        while (parent && (!bg || bg.a === 0)) {
          bg = parseColor(window.getComputedStyle(parent).backgroundColor);
          parent = parent.parentElement;
        }
        if (!bg || bg.a === 0) bg = { r: 255, g: 255, b: 255, a: 1 };

        if (fg && bg && fg.a >= 0.8 && bg.a >= 0.8) {
          const ratio = getContrast(fg, bg);
          const fontSize = parseFloat(style.fontSize);
          const isBold = parseInt(style.fontWeight, 10) >= 700 || style.fontWeight === 'bold';
          const req = fontSize >= 24 || (fontSize >= 18.66 && isBold) ? 3.0 : 4.5;

          if (ratio < req && ratio > 1.05) {
            contrastErrors.push({ text: el.innerText.trim().slice(0, 40), ratio: ratio.toFixed(2), req, fg: style.color, bg: `rgb(${bg.r},${bg.g},${bg.b})` });
          }
        }
      }

      // Check heading skips
      const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      const skips = [];
      let prev = 0;
      for (const h of headings) {
        const lvl = parseInt(h.tagName.substring(1), 10);
        if (prev > 0 && lvl > prev + 1) {
          skips.push({ from: prev, to: lvl, text: h.innerText.slice(0, 40) });
        }
        prev = lvl;
      }

      return { contrastErrors, skips };
    });

    console.log(`  -> Route ${r}: Contrast Errors = ${evaluation.contrastErrors.length}, Heading Skips = ${evaluation.skips.length}`);
    if (evaluation.contrastErrors.length > 0) console.log('     Contrast details:', evaluation.contrastErrors);
    if (evaluation.skips.length > 0) console.log('     Heading skips:', evaluation.skips);
  }

  await browser.close();
  server.kill();
}

run().catch(console.error);
