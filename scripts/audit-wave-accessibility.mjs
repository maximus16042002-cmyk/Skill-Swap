/**
 * WAVE-style Accessibility & DOM Structure Evaluator
 * Evaluates WCAG 2.1 contrast, errors, alerts, features, structural elements, and ARIA semantics
 * across Skill Swap public staging pages: /, /login, /register, /discover
 */

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.AUDIT_BASE_URL || 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const ROUTES = [
  { name: 'Home', path: '/' },
  { name: 'Login', path: '/login' },
  { name: 'Register', path: '/register' },
  { name: 'Discover', path: '/discover' },
];

const OUTPUT_DIR = path.resolve('./audit-results/wave');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function auditWavePage(page, route) {
  const url = `${BASE_URL}${route.path}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1500); // let animations settle

  const report = await page.evaluate((routeName) => {
    const summary = {
      errors: [],
      contrastErrors: [],
      alerts: [],
      features: [],
      structuralElements: [],
      aria: [],
    };

    // 1. Errors: missing alt, empty buttons, empty links, form labels
    const imgs = Array.from(document.querySelectorAll('img'));
    for (const img of imgs) {
      if (!img.hasAttribute('alt')) {
        summary.errors.push({
          type: 'missing_alt',
          selector: img.src ? `img[src*="${img.src.slice(-25)}"]` : 'img',
          snippet: img.outerHTML.slice(0, 150),
          rule: 'WCAG 2.1 - 1.1.1 Non-text Content',
        });
      } else if (img.getAttribute('alt') === '') {
        summary.features.push({
          type: 'null_alt',
          message: 'Decorative image correctly marked with empty alt',
          snippet: img.outerHTML.slice(0, 100),
        });
      } else {
        summary.features.push({
          type: 'alt_present',
          altText: img.getAttribute('alt'),
          snippet: img.outerHTML.slice(0, 100),
        });
      }
    }

    const buttons = Array.from(document.querySelectorAll('button'));
    for (const btn of buttons) {
      const text = btn.innerText.trim();
      const ariaLabel = btn.getAttribute('aria-label') || btn.getAttribute('aria-labelledby');
      const title = btn.getAttribute('title');
      if (!text && !ariaLabel && !title) {
        summary.errors.push({
          type: 'empty_button',
          selector: btn.className ? `button.${btn.className.split(' ')[0]}` : 'button',
          snippet: btn.outerHTML.slice(0, 150),
          rule: 'WCAG 2.1 - 4.1.2 Name, Role, Value',
        });
      } else {
        summary.features.push({
          type: 'button_accessible_name',
          name: text || ariaLabel || title,
        });
      }
    }

    const links = Array.from(document.querySelectorAll('a'));
    for (const a of links) {
      const text = a.innerText.trim();
      const ariaLabel = a.getAttribute('aria-label');
      if (!text && !ariaLabel) {
        summary.errors.push({
          type: 'empty_link',
          href: a.getAttribute('href'),
          snippet: a.outerHTML.slice(0, 150),
          rule: 'WCAG 2.1 - 2.4.4 Link Purpose (In Context)',
        });
      }
    }

    // Form inputs & labels
    const inputs = Array.from(document.querySelectorAll('input:not([type="hidden"]), select, textarea'));
    for (const inp of inputs) {
      const id = inp.id;
      const ariaLabel = inp.getAttribute('aria-label');
      const ariaLabelledby = inp.getAttribute('aria-labelledby');
      const hasAssociatedLabel = id ? Boolean(document.querySelector(`label[for="${id}"]`)) : false;
      const wrappedInLabel = Boolean(inp.closest('label'));

      if (!hasAssociatedLabel && !wrappedInLabel && !ariaLabel && !ariaLabelledby) {
        summary.errors.push({
          type: 'missing_form_label',
          name: inp.name || inp.type || 'input',
          id: inp.id || '(no id)',
          snippet: inp.outerHTML.slice(0, 150),
          rule: 'WCAG 2.1 - 1.3.1 Info and Relationships / 3.3.2 Labels or Instructions',
        });
      } else {
        summary.features.push({
          type: 'form_label_present',
          element: `${inp.tagName.toLowerCase()}[name="${inp.name || inp.id}"]`,
        });
      }
    }

    // 2. Heading hierarchy and structure
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    let prevLevel = 0;
    for (const h of headings) {
      const level = parseInt(h.tagName.substring(1), 10);
      summary.structuralElements.push({
        tag: h.tagName.toLowerCase(),
        text: h.innerText.trim().slice(0, 60),
        level,
      });

      if (prevLevel > 0 && level > prevLevel + 1) {
        summary.alerts.push({
          type: 'skipped_heading_level',
          message: `Heading level skipped from <h${prevLevel}> to <h${level}>`,
          text: h.innerText.trim().slice(0, 60),
          snippet: h.outerHTML.slice(0, 120),
          rule: 'WCAG 2.1 - 1.3.1 Info and Relationships',
        });
      }
      prevLevel = level;
    }

    const h1Count = document.querySelectorAll('h1').length;
    if (h1Count === 0) {
      summary.alerts.push({
        type: 'missing_h1',
        message: 'Page does not contain a level 1 heading (<h1>)',
      });
    } else if (h1Count > 1) {
      summary.alerts.push({
        type: 'multiple_h1',
        message: `Page contains ${h1Count} level 1 headings (<h1>)`,
      });
    }

    // 3. Landmark structure
    const landmarks = ['header', 'nav', 'main', 'footer', 'aside'];
    for (const lm of landmarks) {
      const els = document.querySelectorAll(lm);
      if (els.length > 0) {
        summary.structuralElements.push({
          tag: lm,
          count: els.length,
        });
      }
    }
    if (!document.querySelector('main')) {
      summary.alerts.push({
        type: 'missing_main_landmark',
        message: 'Page is missing a <main> landmark region',
      });
    }

    // 4. ARIA attributes audit
    const ariaEls = Array.from(document.querySelectorAll('[aria-expanded], [aria-haspopup], [aria-modal], [role]'));
    for (const el of ariaEls) {
      summary.aria.push({
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute('role'),
        expanded: el.getAttribute('aria-expanded'),
        haspopup: el.getAttribute('aria-haspopup'),
        modal: el.getAttribute('aria-modal'),
      });
    }

    // 5. Contrast checking (computes effective styles)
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
      if (m) {
        return { r: parseInt(m[1]), g: parseInt(m[2]), b: parseInt(m[3]), a: m[4] !== undefined ? parseFloat(m[4]) : 1 };
      }
      return null;
    }

    function getContrast(c1, c2) {
      const l1 = rgbToLuminance(c1.r, c1.g, c1.b);
      const l2 = rgbToLuminance(c2.r, c2.g, c2.b);
      const bright = Math.max(l1, l2);
      const dark = Math.min(l1, l2);
      return (bright + 0.05) / (dark + 0.05);
    }

    const textNodes = Array.from(document.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, a, button, label'));
    for (const el of textNodes.slice(0, 100)) {
      if (!el.innerText.trim() || el.children.length > 0) continue;
      const style = window.getComputedStyle(el);
      const fg = parseColor(style.color);
      let bg = parseColor(style.backgroundColor);

      // Look up parent background if transparent
      let parent = el.parentElement;
      while (parent && (!bg || bg.a === 0)) {
        const pStyle = window.getComputedStyle(parent);
        bg = parseColor(pStyle.backgroundColor);
        parent = parent.parentElement;
      }
      if (!bg || bg.a === 0) bg = { r: 255, g: 255, b: 255, a: 1 }; // default to white

      if (fg && bg && fg.a >= 0.8 && bg.a >= 0.8) {
        const ratio = getContrast(fg, bg);
        const fontSize = parseFloat(style.fontSize);
        const isBold = parseInt(style.fontWeight, 10) >= 700 || style.fontWeight === 'bold';
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && isBold);
        const requiredRatio = isLarge ? 3.0 : 4.5;

        if (ratio < requiredRatio && ratio > 1.05) {
          summary.contrastErrors.push({
            text: el.innerText.trim().slice(0, 40),
            ratio: ratio.toFixed(2),
            required: requiredRatio,
            fg: style.color,
            bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
            element: `${el.tagName.toLowerCase()}${el.className ? '.' + el.className.split(' ')[0] : ''}`,
            rule: 'WCAG 2.1 - 1.4.3 Contrast (Minimum)',
          });
        }
      }
    }

    return summary;
  }, route.name);

  return {
    route: route.name,
    path: route.path,
    url,
    ...report,
  };
}

async function run() {
  console.log(`[WAVE] Launching Chromium for WAVE-style Accessibility Evaluation...`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const results = [];

  for (const route of ROUTES) {
    console.log(`[WAVE] Evaluating route: ${route.name} (${route.path})...`);
    try {
      const res = await auditWavePage(page, route);
      results.push(res);
      console.log(`  -> ${route.name}: Errors=${res.errors.length}, ContrastErrors=${res.contrastErrors.length}, Alerts=${res.alerts.length}, Structural=${res.structuralElements.length}`);
    } catch (err) {
      console.error(`  [ERROR] Failed to evaluate ${route.name}:`, err.message);
      results.push({ route: route.name, path: route.path, error: err.message });
    }
  }

  await browser.close();

  fs.writeFileSync(path.join(OUTPUT_DIR, 'wave-summary.json'), JSON.stringify(results, null, 2));
  console.log(`\n[SUCCESS] WAVE Accessibility Evaluation complete. Saved to ${OUTPUT_DIR}/wave-summary.json`);
}

run().catch(console.error);
