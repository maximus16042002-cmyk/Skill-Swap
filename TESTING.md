# Testing

How to run the checks for Skill Swap, locally and in CI.

## What's tested

| Layer | Tool | What it covers | Command |
|---|---|---|---|
| Lint | ESLint 9 (`eslint.config.js`) | React hooks rules, unused code, `eval` and `javascript:` URLs | `npm run lint` |
| Logic | Node test runner (`node:test`) | Matching, affinity ranking, XP and levels, sessions, `.ics` export, formatting | `node --test tests/logic.test.mjs` |
| Auth and input guards | Node test runner (`node:test`) | `safeUrl`, the college email check, auth error messages | `node --test tests/security-and-auth.test.mjs` |
| Swap request checks | Plain Node script | Swap request rules, service exports, status values | `node test-sprint6-requests.mjs` |
| Firestore rules | `@firebase/rules-unit-testing` + emulator | 72 allow/deny tests across all collections | `npm run test:rules` |
| End-to-end and accessibility | Playwright + `@axe-core/playwright` | Routing, route guards, form validation, WCAG 2.1 AA checks, mobile sizes | `npm run test:e2e` |
| Build size | Vite + `scripts/check-bundle-size.mjs` | Fails if a chunk goes over budget | `npm run build && npm run check:bundle` |

`npm test` runs the logic, auth and swap request checks together.

## What you need

- Node 20 or newer, and npm
- Java 21 or newer, for the Firebase emulators (`npm run test:rules`, `npm run test:e2e`, `npm run emulators`). On Windows it doesn't have to be the default: if an older Java comes first, these commands look for a newer one in `Program Files`.
- Playwright's Chromium, installed with `npx playwright install chromium`. After a Playwright update, run that again.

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

Firestore rules:

```bash
npm run test:rules
```

This starts a throwaway Firestore emulator with the project ID `demo-skill-swap-rules`, runs [`tests/rules.test.mjs`](tests/rules.test.mjs), and shuts it down. It never touches the real Firebase project.

Browser tests:

```bash
npm run test:e2e
```

This builds the app for the emulators, starts throwaway Auth and Firestore emulators, adds the demo students and runs all 25 tests in Chromium. The test build goes into `node_modules/.cache`, so `dist` stays as it was. This doesn't touch the real Firebase project either.

To run only some of them, put a file or a Playwright option after `--`:

```bash
npm run test:e2e -- tests/e2e/emulator-flow.spec.js
```

The logic, rules and browser tests one after the other:

```bash
npm run test:all
```

To see the report of the last browser tests:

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
| Playwright E2E | `e2e.yml` | push, PR to `main`, manual | Seeds the emulators and runs the Playwright and axe tests in Chromium, Firefox and WebKit |
| CodeQL | `codeql.yml` | push, PR, weekly, manual | GitHub CodeQL for JavaScript |
| Semgrep | `sast-semgrep.yml` | push, PR, weekly, manual | Semgrep static analysis |
| Gitleaks | `secrets.yml` | push, PR, manual | Scans the full git history for secrets |
| Dependencies | `dependency-review.yml` | push, PR, weekly, manual | GitHub dependency review on PRs, plus `npm audit` |
| OWASP ZAP | `dast.yml` | push, PR, manual | Serves the build on port 4173 and runs a passive ZAP scan |

## When something fails

If ESLint fails, go to the file and line it reports. It's usually an unused variable, a hook dependency, or a banned pattern.

If a command says it needs Java 21, install it (for example Eclipse Temurin) and try again. On macOS and Linux, `java -version` has to show 21 or newer.

If an emulator's port is taken, the emulators are already running, probably from `npm run emulators` in another terminal. Stop them there with Ctrl+C first.

If Playwright can't find its browser, run `npx playwright install chromium`. Screenshots and videos of failed browser tests end up in `test-results/`, and in the report.

For ZAP alerts, download the `owasp-zap-baseline-report` artifact from the Actions run and open `report_html.html`.
