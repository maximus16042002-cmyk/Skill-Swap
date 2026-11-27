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

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const usingEmulators = String(env.VITE_USE_EMULATORS) === 'true';

// Check if Firebase configuration is provided
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'your_api_key_here' &&
  !firebaseConfig.apiKey.startsWith('mock-') &&
  firebaseConfig.projectId
);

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
  const isFirstInit = !getApps().length;
  app = isFirstInit ? initializeApp(firebaseConfig) : getApp();

  auth = getAuth(app);
  db = isFirstInit ? createFirestore(app) : getFirestore(app);

  if (usingEmulators && isFirstInit) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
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
