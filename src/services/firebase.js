/**
 * Firebase Initialization and Configuration Service
 *
 * Uses environment variables prefixed with VITE_ to keep secrets out of source.
 * - `npm run dev`      → live Firebase project from `.env`
 * - `npm run dev:emu`  → local Emulator Suite from `.env.emulator`
 *
 * Firestore uses a persistent, multi-tab IndexedDB cache in the browser so the
 * app keeps working offline and syncs when the connection returns (Sprint 11).
 * Only tabs with the same sign-in share it: see `matchDatabaseToSignIn`.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, beforeAuthStateChanged, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  connectFirestoreEmulator,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
} from 'firebase/firestore';

const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : (typeof process !== 'undefined' && process.env ? process.env : {});

const PLACEHOLDER_KEYS = new Set([
  'your_api_key_here',
  'your_firebase_web_api_key_placeholder',
]);

/**
 * Resolves runtime Firebase and demo-mode flags safely from environment variables.
 * Demo authentication is NEVER allowed in production builds and always requires
 * an explicit development-only opt-in (`VITE_ENABLE_DEMO_AUTH=true`).
 *
 * @param {Record<string, any>} envObj
 */
export const resolveFirebaseEnvironment = (envObj = {}) => {
  const mode = String(envObj?.MODE || '');
  const isProductionBuild = Boolean(envObj?.PROD) && mode !== 'emulator' && mode !== 'test';
  const usingEmulators = !isProductionBuild && String(envObj?.VITE_USE_EMULATORS || '').trim() === 'true';
  const isDemoAuthEnabled = !isProductionBuild && String(envObj?.VITE_ENABLE_DEMO_AUTH || '').trim() === 'true';

  const apiKey = String(envObj?.VITE_FIREBASE_API_KEY || '').trim();
  const projectId = String(envObj?.VITE_FIREBASE_PROJECT_ID || '').trim();
  const isFirebaseConfigured = Boolean(
    apiKey &&
    !PLACEHOLDER_KEYS.has(apiKey) &&
    !apiKey.startsWith('mock-') &&
    projectId &&
    projectId !== 'your-project-id'
  );

  return {
    isProductionBuild,
    usingEmulators,
    isDemoAuthEnabled,
    isFirebaseConfigured,
    config: {
      apiKey: envObj?.VITE_FIREBASE_API_KEY,
      authDomain: envObj?.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: envObj?.VITE_FIREBASE_PROJECT_ID,
      storageBucket: envObj?.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: envObj?.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: envObj?.VITE_FIREBASE_APP_ID,
      measurementId: envObj?.VITE_FIREBASE_MEASUREMENT_ID,
    },
  };
};

const resolved = resolveFirebaseEnvironment(env);
const firebaseConfig = resolved.config;
export const isProductionBuild = resolved.isProductionBuild;
export const usingEmulators = resolved.usingEmulators;
export const isDemoAuthEnabled = resolved.isDemoAuthEnabled;
export const isFirebaseConfigured = resolved.isFirebaseConfigured;

let app;
let auth;
let db;
let dbIsShared;

const inBrowser = typeof window !== 'undefined' && typeof indexedDB !== 'undefined';

const createFirestore = (shared) => {
  if (!inBrowser) return getFirestore(app);
  try {
    return initializeFirestore(app, {
      localCache: shared
        ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        : memoryLocalCache(),
    });
  } catch (err) {
    // Already initialised (e.g. Vite HMR) or persistence unavailable (private mode).
    return getFirestore(app);
  }
};

const openDatabase = (shared) => {
  db = createFirestore(shared);
  dbIsShared = shared;
  if (usingEmulators) connectFirestoreEmulator(db, '127.0.0.1', 8080);
};

/** With "Keep me signed in" off, Firebase keeps the sign-in in this tab's sessionStorage. */
const isSignedInForThisTabOnly = () => {
  try {
    return sessionStorage.getItem(`firebase:authUser:${firebaseConfig.apiKey}:${app.name}`) !== null;
  } catch {
    return false;
  }
};

/**
 * Tabs that share the offline copy share one connection too, and it sends every tab's requests
 * with the first tab's sign-in. So only tabs with the same sign-in may share. A tab that is signed
 * out, or signed in for itself only, gets its own connection and keeps nothing on the computer.
 */
const matchDatabaseToSignIn = (user) => {
  const shared = Boolean(user) && !isSignedInForThisTabOnly();
  const wasShared = dbIsShared;
  if (!user || shared !== wasShared) {
    terminate(db).catch(() => {});
    openDatabase(shared);
  }
  if (changedHere && (shared || wasShared)) otherTabs?.postMessage(user?.uid);
  changedHere = false;
};

/**
 * Firebase takes about a second to notice a sign-in or sign-out in another tab. Until then this tab
 * would send that tab's requests as the wrong student, so it lets go and loads again right away.
 */
const otherTabs = inBrowser && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('skillswap-sign-in') : null;
let changedHere = false;

const followOtherTab = ({ data: uid }) => {
  if (!dbIsShared || !auth.currentUser || auth.currentUser.uid === uid) return;
  terminate(db).catch(() => {});
  window.location.reload();
};

export const hasOfflineCopy = () => dbIsShared;

try {
  if (isProductionBuild && !isFirebaseConfigured) {
    console.warn('Firebase configuration warning: Missing Firebase environment variables in production build. Failing closed.');
  } else {
    const isFirstInit = !getApps().length;
    app = isFirstInit ? initializeApp(firebaseConfig) : getApp();

    auth = getAuth(app);

    if (isFirstInit) {
      if (usingEmulators) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      openDatabase(!isSignedInForThisTabOnly());
      if (inBrowser) {
        // First in line, so the right database is there before anything else hears of a sign-in.
        onAuthStateChanged(auth, matchDatabaseToSignIn);
        beforeAuthStateChanged(auth, () => { changedHere = true; }); // not called for another tab's change
        if (otherTabs) otherTabs.onmessage = followOtherTab;
      }
    } else {
      db = getFirestore(app);
    }
  }
} catch (error) {
  console.warn(
    'Firebase initialization notice:',
    'Firebase environment variables need to be set with your active Firebase project credentials.',
    error.message
  );
}

export { app, auth, db };
export default firebaseConfig;
