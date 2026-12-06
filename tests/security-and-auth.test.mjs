/**
 * Skill Swap — Security, Auth Validation & Service Guardrail Unit Tests
 * Run with: npm test
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { safeUrl } from '../src/utils/format.js';
import { isValidCollegeEmail, collegeDomain, collegeLabel } from '../src/utils/constants.js';
import { resolveFirebaseEnvironment } from '../src/services/firebase.js';
import {
  isReservedAdminEmail,
  mapFirebaseAuthError,
  registerStudent,
  loginStudent,
  loginAdmin,
  getStoredAdminSession,
  resetStudentPassword,
} from '../src/services/authService.js';
import {
  normalizeSkillName,
  hasDuplicateCaseInsensitive,
} from '../src/services/firestoreService.js';
import { proposeSession } from '../src/services/sessionService.js';
import { submitReview } from '../src/services/reviewService.js';
import { sendMessage } from '../src/services/chatService.js';

describe('URL sanitization (XSS prevention)', () => {
  test('accepts valid https and http URLs', () => {
    assert.equal(safeUrl('https://github.com/student'), 'https://github.com/student');
    assert.equal(safeUrl('  http://example.com/meet  '), 'http://example.com/meet');
  });

  test('rejects javascript:, data:, vbscript: and malformed URLs', () => {
    assert.equal(safeUrl('javascript:alert(1)'), null);
    assert.equal(safeUrl('  JAVASCRIPT:alert(document.cookie)  '), null);
    assert.equal(safeUrl('data:text/html,<script>alert(1)</script>'), null);
    assert.equal(safeUrl('vbscript:msgbox(1)'), null);
    assert.equal(safeUrl('/relative/path'), null);
    assert.equal(safeUrl(''), null);
    assert.equal(safeUrl(null), null);
  });
});

describe('Domain & role email validation', () => {
  test('isValidCollegeEmail accepts .edu.in, .ac.in and .edu college addresses', () => {
    assert.equal(isValidCollegeEmail('ananya.sharma@mountcarmeluniversity.edu.in'), true);
    assert.equal(isValidCollegeEmail('  Student_01@MountCarmelUniversity.EDU.IN  '), true);
    assert.equal(isValidCollegeEmail('farah.khan@samplecollege.ac.in'), true);
    assert.equal(isValidCollegeEmail('student@cs.example.edu'), true);
    assert.equal(collegeDomain(' Ananya@MountCarmelUniversity.edu.in'), 'mountcarmeluniversity.edu.in');
    assert.equal(collegeLabel('ananya@mountcarmeluniversity.edu.in'), 'Mount Carmel University');
    assert.equal(collegeLabel('someone@other.ac.in'), 'other.ac.in');
  });

  test('isValidCollegeEmail rejects personal, empty-local-part and lookalike domains', () => {
    assert.equal(isValidCollegeEmail('student@gmail.com'), false);
    assert.equal(isValidCollegeEmail('@mountcarmeluniversity.edu.in'), false);
    assert.equal(isValidCollegeEmail('user@edu.in.evil.com'), false);
    assert.equal(isValidCollegeEmail('user@edu.in'), false);
    assert.equal(isValidCollegeEmail('a@b@mountcarmeluniversity.edu.in'), false);
    assert.equal(isValidCollegeEmail('bad email@mountcarmeluniversity.edu.in'), false);
    assert.equal(isValidCollegeEmail(''), false);
    assert.equal(isValidCollegeEmail(null), false);
  });

  test('isReservedAdminEmail detects admin@ prefix safely', () => {
    assert.equal(isReservedAdminEmail('admin@mountcarmeluniversity.edu.in'), true);
    assert.equal(isReservedAdminEmail('  ADMIN@mountcarmeluniversity.edu.in '), true);
    assert.equal(isReservedAdminEmail('student@mountcarmeluniversity.edu.in'), false);
  });
});

describe('Auth error mapping & uninitialized guards', () => {
  test('maps Firebase auth error codes to safe user-friendly messages', () => {
    assert.match(mapFirebaseAuthError({ code: 'auth/email-already-in-use' }), /already exists/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/weak-password' }), /at least 6 characters/i);
    assert.match(mapFirebaseAuthError({ code: 'auth/too-many-requests' }), /temporarily disabled/i);
    assert.equal(mapFirebaseAuthError(null), 'An unexpected error occurred. Please try again.');
  });

  test('auth helpers fail cleanly when Firebase Auth is not configured', async () => {
    await assert.rejects(() => registerStudent('a@mountcarmeluniversity.edu.in', 'Pass123!'), /not initialized/i);
    await assert.rejects(() => loginStudent('a@mountcarmeluniversity.edu.in', 'Pass123!'), /not initialized/i);
    await assert.rejects(() => resetStudentPassword('a@mountcarmeluniversity.edu.in'), /not initialized/i);
  });
});

describe('Admin authentication hardening & negative security tests (Priority 1)', () => {
  test('production build never activates demo auth even if Firebase config is missing or VITE_ENABLE_DEMO_AUTH=true', () => {
    const missingProd = resolveFirebaseEnvironment({ PROD: true, MODE: 'production' });
    assert.equal(missingProd.isProductionBuild, true);
    assert.equal(missingProd.isFirebaseConfigured, false);
    assert.equal(missingProd.isDemoAuthEnabled, false);
    assert.equal(missingProd.usingEmulators, false);

    const poisonedProd = resolveFirebaseEnvironment({
      PROD: true,
      MODE: 'production',
      VITE_ENABLE_DEMO_AUTH: 'true',
      VITE_USE_EMULATORS: 'true',
    });
    assert.equal(poisonedProd.isProductionBuild, true);
    assert.equal(poisonedProd.isDemoAuthEnabled, false);
    assert.equal(poisonedProd.usingEmulators, false);
  });

  test('demo auth activates only with explicit non-production opt-in', () => {
    const plainDev = resolveFirebaseEnvironment({ PROD: false, MODE: 'development' });
    assert.equal(plainDev.isDemoAuthEnabled, false);

    const optedInDev = resolveFirebaseEnvironment({
      PROD: false,
      MODE: 'emulator',
      VITE_USE_EMULATORS: 'true',
      VITE_ENABLE_DEMO_AUTH: 'true',
    });
    assert.equal(optedInDev.isProductionBuild, false);
    assert.equal(optedInDev.isDemoAuthEnabled, true);
    assert.equal(optedInDev.usingEmulators, true);
  });

  test('loginAdmin fails closed in production mode and rejects demo credentials or unconfigured auth', async () => {
    await assert.rejects(
      () => loginAdmin('admin@mountcarmeluniversity.edu.in', 'admin123', { demoEnabled: false, firebaseReady: false, authClient: null }),
      /not configured|disabled/i
    );
    await assert.rejects(
      () => loginAdmin('student@mountcarmeluniversity.edu.in', 'admin123', { demoEnabled: false, firebaseReady: true, authClient: {} }),
      /Access Denied/i
    );
    await assert.rejects(
      () => loginAdmin('admin@mountcarmeluniversity.edu.in', '', { demoEnabled: false, firebaseReady: true, authClient: {} }),
      /password is required/i
    );
  });

  test('localStorage manipulation cannot establish administrator authorization', () => {
    globalThis.localStorage = {
      _data: { skillswap_admin_session: JSON.stringify({ uid: 'forged', isAdmin: true, role: 'admin' }) },
      getItem(k) { return this._data[k] || null; },
      removeItem(k) { delete this._data[k]; },
    };
    const session = getStoredAdminSession();
    assert.equal(session, null);
    assert.equal(globalThis.localStorage.getItem('skillswap_admin_session'), null);
    delete globalThis.localStorage;
  });
});

describe('Input normalization & service validation guardrails', () => {
  test('skill normalization and case-insensitive deduplication', () => {
    assert.equal(normalizeSkillName('  React.js  '), 'React.js');
    assert.equal(normalizeSkillName(null), '');
    assert.equal(hasDuplicateCaseInsensitive(['Python', 'Figma'], '  python '), true);
    assert.equal(hasDuplicateCaseInsensitive(['Python', 'Figma'], 'SQL'), false);
  });

  test('service mutators fail safely before hitting Firestore on invalid state', async () => {
    await assert.rejects(() => proposeSession({ request: null, me: { uid: 'u1' } }), /not initialized|accepted/i);
    await assert.rejects(() => submitReview({ session: null, me: { uid: 'u1' }, rating: 5 }), /not initialized|completed/i);
    await assert.rejects(() => sendMessage('c1', 'u1', '   '), /not initialized|empty|signed in/i);
  });
});
