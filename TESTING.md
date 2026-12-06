# Testing

How to run the checks for Skill Swap, locally and in CI.

## What's tested

| Layer | Tool | What it covers | Command |
|---|---|---|---|
| Lint | ESLint 9 (`eslint.config.js`) | React hooks rules, unused code, `eval` and `javascript:` URLs | `npm run lint` |
| Logic | Node test runner (`node:test`) | Matching, affinity ranking, XP and levels, sessions, `.ics` export, formatting | `node --test tests/logic.test.mjs` |
| Auth and input guards | Node test runner (`node:test`) | `safeUrl`, the `@mccblr.edu.in` check, auth error messages | `node --test tests/security-and-auth.test.mjs` |
| Swap request checks | Plain Node script | Swap request rules, service exports, status values | `node test-sprint6-requests.mjs` |
| Firestore rules | `@firebase/rules-unit-testing` + emulator | 70 allow/deny tests across all collections | `npm run test:rules` |
| End-to-end and accessibility | Playwright + `@axe-core/playwright` | Routing, route guards, form validation, WCAG 2.1 AA checks, mobile sizes | `npm run test:e2e` |
| Build size | Vite + `scripts/check-bundle-size.mjs` | Fails if a chunk goes over budget | `npm run build && npm run check:bundle` |

`npm test` runs the logic, auth and swap request checks together.

## What you need

- Node 20 or newer, and npm
- Java 17 or 21, only for the Firebase emulators (`npm run test:rules`, `npm run emulators`)
- Playwright's Chromium, installed once with `npx playwright install chromium`

## Running the tests

```bash
npm ci
npm run lint
npm test
```

Build and bundle check:

```bash
npm run build
npm run check:bundle
```

Firestore rules (needs Java):

```bash
npm run test:rules
```

This starts a throwaway Firestore emulator with the project ID `demo-skill-swap-rules`, runs [`tests/rules.test.mjs`](tests/rules.test.mjs), and shuts it down. It never touches the real Firebase project.

Playwright, against the built app:

```bash
npm run build
npm run test:e2e
```

Playwright with logged-in flows on the emulators:

```bash
npx vite build --mode emulator
npx -y firebase-tools@15.31.0 emulators:exec --only auth,firestore --project demo-skill-swap "node scripts/seed-emulator.mjs && npx playwright test tests/e2e/emulator-flow.spec.js"
```

To see the report, traces and screenshots:

```bash
npx playwright show-report
```

## Dependency and secret checks

```bash
npm audit
npm audit --omit=dev --audit-level=high
```

If you have [Gitleaks](https://github.com/gitleaks/gitleaks) installed:

```bash
gitleaks detect --source . --config .gitleaks.toml --verbose
```

## CI (GitHub Actions)

The workflows are in `.github/workflows/`:

| Workflow | File | Runs on | What it does |
|---|---|---|---|
| CI | `ci.yml` | push, PR to `main`, manual | Lint, unit tests, build, bundle size |
| Firebase rules | `firebase-tests.yml` | push, PR to `main`, manual | Installs Java 21 and runs the rules tests |
| Playwright E2E | `e2e.yml` | push, PR to `main`, manual | Seeds the emulators and runs the Playwright and axe tests in Chromium and Firefox |
| CodeQL | `codeql.yml` | push, PR, weekly, manual | GitHub CodeQL for JavaScript |
| Semgrep | `sast-semgrep.yml` | push, PR, weekly, manual | Semgrep static analysis |
| Gitleaks | `secrets.yml` | push, PR, manual | Scans the full git history for secrets |
| Dependencies | `dependency-review.yml` | push, PR, weekly, manual | GitHub dependency review on PRs, plus `npm audit` |
| OWASP ZAP | `dast.yml` | push, PR, manual | Serves the build on port 4173 and runs a passive ZAP scan |

## When something fails

If ESLint fails, go to the file and line it reports. It's usually an unused variable, a hook dependency, or a banned pattern.

If `npm run test:rules` complains about `java`, install Java 21 (for example Eclipse Temurin) and check that `java -version` works.

If Playwright times out on `webServer`, port 4173 is probably in use. Free it, or run `PLAYWRIGHT_PORT=4174 npm run test:e2e`. Screenshots and traces end up in `test-results/` and `playwright-report/`.

For ZAP alerts, download the `owasp-zap-baseline-report` artifact from the Actions run and open `report_html.html`.
