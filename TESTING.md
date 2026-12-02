# Testing & Quality Assurance Guide — Skill Swap

This document describes the automated testing, static analysis, security auditing, and browser verification infrastructure for **Skill Swap**.

---

## 1. Testing Architecture Overview

| Layer | Tool / Framework | Scope | Command |
|---|---|---|---|
| **Static Code Quality** | ESLint v9 (`eslint.config.js`) | React 19 hooks, unused code, unsafe `eval`/`javascript:` patterns | `npm run lint` |
| **Pure Business Logic** | Node.js Test Runner (`node:test`) | Matching, affinity, derived XP, levels, sessions, `.ics` export, formatting | `node --test tests/logic.test.mjs` |
| **Security & Auth Guardrails** | Node.js Test Runner (`node:test`) | URL sanitization (`safeUrl`), `@mccblr.edu.in` domain validation, auth error mapping | `node --test tests/security-and-auth.test.mjs` |
| **Sprint 6 Regression** | Custom Node Verification Script | `swapRequests` schema rules, service exports, status validation | `node test-sprint6-requests.mjs` |
| **Firebase Security Rules** | `@firebase/rules-unit-testing` + Emulator | 70 positive & negative rules tests across all Firestore collections (domain verification, meeting link security, privilege escalation prevention) | `npm run test:rules` |
| **End-to-End & Accessibility** | Playwright + `@axe-core/playwright` | Routing, auth guards, form validation, WCAG 2.0/2.1 AA checks, responsive viewports | `npm run test:e2e` |
| **Build & Bundle Budget** | Vite 6 + `scripts/check-bundle-size.mjs` | Production compilation & chunk size regression guard | `npm run build && npm run check:bundle` |

---

## 2. Local Prerequisites

- **Node.js** `>= 20.x` and **npm**
- **Java Runtime (JDK/JRE 17 or 21)** — *Required only for running the Firebase Local Emulator Suite (`npm run test:rules` and `npm run emulators`).*
- **Playwright Chromium** — Install once locally via:
  ```bash
  npx playwright install chromium
  ```

---

## 3. Running Tests Locally

### Install dependencies cleanly
```bash
npm ci
```

### Static analysis & unit tests
```bash
npm run lint
npm test
```

### Build & bundle verification
```bash
npm run build
npm run check:bundle
```

### Firebase Security Rules tests (requires Java installed)
```bash
npm run test:rules
```
This automatically boots an isolated Firestore Emulator using project ID `demo-skill-swap-rules`, runs [`tests/rules.test.mjs`](tests/rules.test.mjs), and shuts down without touching production Firebase.

### End-to-End & Accessibility tests (Playwright)
First build the app, then execute Playwright against the local Vite preview server:
```bash
npm run build
npm run test:e2e
```
To run with emulator-backed authenticated flows:
```bash
npx vite build --mode emulator
npx -y firebase-tools@15.31.0 emulators:exec --only auth,firestore --project demo-skill-swap "node scripts/seed-emulator.mjs && npx playwright test tests/e2e/emulator-flow.spec.js"
```
View the HTML Playwright report and failure traces/screenshots:
```bash
npx playwright show-report
```

---

## 4. Dependency & Secret Auditing

### Dependency vulnerability audit
```bash
npm audit
npm audit --omit=dev --audit-level=high
```

### Local secret detection (Gitleaks)
If [Gitleaks](https://github.com/gitleaks/gitleaks) is installed locally:
```bash
gitleaks detect --source . --config .gitleaks.toml --verbose
```

---

## 5. GitHub Actions CI/CD Workflows

All automated checks live under `.github/workflows/`:

| Workflow | File | Triggers | Purpose |
|---|---|---|---|
| **Skill Swap CI** | `.github/workflows/ci.yml` | Push, PR (`main`), Manual | Runs ESLint, unit/security tests, production build, and bundle-size verification |
| **Firebase Rules** | `.github/workflows/firebase-tests.yml` | Push, PR (`main`), Manual | Installs Java 21 and runs Firestore Security Rules tests against the emulator |
| **Playwright E2E** | `.github/workflows/e2e.yml` | Push, PR (`main`), Manual | Seeds Firebase Auth/Firestore emulators and runs Chromium + Firefox E2E + Axe checks |
| **CodeQL SAST** | `.github/workflows/codeql.yml` | Push, PR, Weekly Cron, Manual | Runs GitHub CodeQL `javascript-typescript` (Public repos / GHAS) |
| **Semgrep SAST** | `.github/workflows/sast-semgrep.yml` | Push, PR, Weekly Cron, Manual | Free JS/React SAST scan compatible with both Private & Public repos |
| **Gitleaks Secrets** | `.github/workflows/secrets.yml` | Push, PR, Manual | Scans full Git commit history for leaked credentials and service accounts |
| **Dependency Audit** | `.github/workflows/dependency-review.yml` | Push, PR, Weekly Cron, Manual | Runs GitHub Dependency Review (PRs) and `npm audit` |
| **OWASP ZAP DAST** | `.github/workflows/dast.yml` | Push, PR, Manual | Serves production bundle locally on port 4173 and runs OWASP ZAP passive baseline scan |

---

## 6. Troubleshooting & Interpreting Failures

- **ESLint fails**: Check the reported file path and line number; fix unused variables, React hook dependency warnings, or banned patterns (`eval`, `javascript:` URLs).
- **`npm run test:rules` fails with `java` error**: Install Java 21 (e.g., Eclipse Temurin) and ensure `java -version` works in your terminal.
- **Playwright fails on `webServer` timeout**: Ensure port `4173` is free or override with `PLAYWRIGHT_PORT=4174 npm run test:e2e`. Inspect failure screenshots and traces under `test-results/` or `playwright-report/`.
- **OWASP ZAP alerts**: Download the `owasp-zap-baseline-report` GitHub Actions artifact (`report_html.html`) to inspect passive header/cookie findings and triage false positives.
