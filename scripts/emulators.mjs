/**
 * Runs the local Firebase emulators with everything they need:
 *
 *   npm run emulators    keeps them running for the offline demo
 *   npm run test:rules   Firestore rules tests
 *   npm run test:e2e     browser tests, on a fresh build with the demo students
 *
 * Anything after "--" goes to Playwright: npm run test:e2e -- tests/e2e/app.spec.js
 * The real Firebase project is never touched.
 */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';

const MIN_JAVA = 21;
const JAVA_VENDORS = ['Eclipse Adoptium', 'Java', 'Microsoft', 'Zulu', 'Amazon Corretto'];
const BUILD_DIR = 'node_modules/.cache/e2e-build'; // not dist, so a test build can't be deployed by mistake

const [task, ...options] = process.argv.slice(2);

/** Runs a command in this terminal and resolves with its exit code. */
function run(command, args = [], { env = {}, shell = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: 'inherit', shell, env: { ...process.env, ...env } });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

const node = (...args) => run(process.execPath, args);

function firebase(command, env) {
  useNewEnoughJava();
  return run(`npx -y firebase-tools@15.31.0 ${command}`, [], { env, shell: true });
}

/**
 * firebase-tools starts whichever Java comes first in the PATH. On Windows that is often an old one,
 * even with a newer one installed, so look in the usual folders before giving up.
 */
function useNewEnoughJava() {
  const current = Number(/version "(\d+)/.exec(spawnSync('java', ['-version'], { encoding: 'utf8' }).stderr)?.[1] ?? 0);
  if (current >= MIN_JAVA) return;

  const [newer] = JAVA_VENDORS.map((vendor) => path.join(process.env.ProgramFiles ?? '', vendor))
    .filter((folder) => existsSync(folder))
    .flatMap((folder) => readdirSync(folder).map((name) => path.join(folder, name)))
    .map((home) => ({ home, version: javaVersion(home) }))
    .filter(({ version }) => version >= MIN_JAVA)
    .sort((a, b) => a.version - b.version);

  if (!newer) {
    const found = current ? `, and this computer uses Java ${current}` : '';
    console.error(`The Firebase emulators need Java ${MIN_JAVA} or newer${found}. Install it from https://adoptium.net and try again.`);
    process.exit(1);
  }
  console.log(`Using Java ${newer.version} from ${newer.home}`);
  process.env.PATH = `${path.join(newer.home, 'bin')}${path.delimiter}${process.env.PATH}`;
}

/** Every Java folder has a "release" file that names its version. */
function javaVersion(home) {
  const file = path.join(home, 'release');
  return existsSync(file) ? Number(/JAVA_VERSION="(\d+)/.exec(readFileSync(file, 'utf8'))?.[1] ?? 0) : 0;
}

/** A free port, so that a preview left open in another window isn't tested by mistake. */
function freePort() {
  return new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

const tasks = {
  start: () => firebase('emulators:start --only auth,firestore --project demo-skill-swap'),

  rules: () => firebase('emulators:exec --only firestore --project demo-skill-swap-rules "node --test tests/rules.test.mjs"'),

  async e2e() {
    const failed = await node('node_modules/vite/bin/vite.js', 'build', '--mode', 'emulator', '--outDir', BUILD_DIR, '--logLevel', 'warn');
    if (failed) return failed;
    const port = await freePort();
    return firebase('emulators:exec --only auth,firestore --project demo-skill-swap "node scripts/emulators.mjs browser-tests"', {
      VITE_USE_EMULATORS: 'true', // the tests read these two; the build has them from .env.emulator
      VITE_ENABLE_DEMO_AUTH: 'true',
      PLAYWRIGHT_BUILD_DIR: BUILD_DIR,
      PLAYWRIGHT_PORT: String(port),
      PLAYWRIGHT_OPTIONS: JSON.stringify(options),
      STAGING_URL: process.env.STAGING_URL ?? `http://127.0.0.1:${port}`,
    });
  },

  // Started by e2e, once the emulators are up.
  async 'browser-tests'() {
    const failed = await node('scripts/seed-emulator.mjs');
    return failed || node('node_modules/@playwright/test/cli.js', 'test', ...JSON.parse(process.env.PLAYWRIGHT_OPTIONS));
  },
};

if (!tasks[task]) {
  console.error('Use npm run emulators, npm run test:rules or npm run test:e2e.');
  process.exit(1);
}
process.on('SIGINT', () => {}); // Ctrl+C reaches the emulators as well; wait until they have shut down
process.exitCode = await tasks[task]();
