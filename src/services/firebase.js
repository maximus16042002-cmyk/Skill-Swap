/**
 * Firebase Initialization and Configuration Service
 *
 * Uses environment variables prefixed with VITE_ to keep secrets out of source.
 * - `npm run dev`      → live Firebase project from `.env`
 * - `npm run dev:emu`  → local Emulator Suite from `.env.emulator`
 *
 * Firestore uses a persistent, multi-tab IndexedDB cache in the browser so the
 * app keeps working offline and syncs when the connection returns (Sprint 11).
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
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

const createFirestore = (firebaseApp) => {
  const inBrowser = typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
  if (!inBrowser) return getFirestore(firebaseApp);
  try {
    return initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch (err) {
    // Already initialised (e.g. Vite HMR) or persistence unavailable (private mode).
    return getFirestore(firebaseApp);
  }
};

try {
  if (isProductionBuild && !isFirebaseConfigured) {
    console.warn('Firebase configuration warning: Missing Firebase environment variables in production build. Failing closed.');
  } else {
    const isFirstInit = !getApps().length;
    app = isFirstInit ? initializeApp(firebaseConfig) : getApp();

    auth = getAuth(app);
    db = isFirstInit ? createFirestore(app) : getFirestore(app);

    if (usingEmulators && isFirstInit) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8080);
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
