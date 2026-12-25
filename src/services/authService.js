/**
 * Skill Swap - Authentication Service
 * 
 * Provides production Firebase Authentication methods:
 * - Email/password registration with student profile metadata
 * - Email/password login
 * - Sign out
 * - Password reset via email
 * - Session state listener
 * - User-friendly Firebase error mapping
 */

import { auth, isFirebaseConfigured, isDemoAuthEnabled, usingEmulators } from './firebase.js';
import { createUserProfile, getUserProfile } from './firestoreService.js';
import { checkIsFirestoreAdmin } from './announcementService.js';
import { isValidCollegeEmail, ALLOWED_EMAIL_HINT } from '../utils/constants.js';
import { 
  browserSessionPersistence,
  indexedDBLocalPersistence,
  setPersistence,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  sendEmailVerification,
  applyActionCode,
  reload,
  updateProfile,
  getIdTokenResult,
  onAuthStateChanged 
} from 'firebase/auth';

const PROFILE_STORAGE_PREFIX = 'skillswap_profile_';
const PENDING_REG_PREFIX = 'skillswap_pending_reg_';

/** Administrator accounts (admin@…) never get a student profile. */
export const isReservedAdminEmail = (email = '') => String(email).trim().toLowerCase().startsWith('admin@');
const ADMIN_SESSION_KEY = 'skillswap_admin_session';

/**
 * Retrieve cached student profile metadata for a user ID
 * @param {string} uid 
 * @returns {object|null}
 */
export const getStoredUserProfile = (uid) => {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${PROFILE_STORAGE_PREFIX}${uid}`);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read stored user profile:', err);
  }
  return null;
};

/**
 * Save student profile metadata to local cache (prepares structure for Firestore in Sprint 3)
 * @param {object} profileData 
 */
export const saveStoredUserProfile = (profileData) => {
  if (!profileData?.uid) return;
  try {
    localStorage.setItem(
      `${PROFILE_STORAGE_PREFIX}${profileData.uid}`,
      JSON.stringify(profileData)
    );
  } catch (err) {
    console.warn('Could not cache user profile:', err);
  }
};

/**
 * Browser storage must NEVER independently establish administrator authorization.
 * Returns null and purges any legacy stored admin session token.
 * @returns {null}
 */
export const getStoredAdminSession = () => {
  clearAdminSession();
  return null;
};

/**
 * No-op retained for backward compatibility; admin authority is never persisted in browser storage.
 */
export const saveAdminSession = () => {};

/**
 * Clear any legacy admin session entry from browser storage
 */
export const clearAdminSession = () => {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(ADMIN_SESSION_KEY);
    if (typeof localStorage !== 'undefined') localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch (err) {
    console.warn('Could not clear admin session:', err);
  }
};

/**
 * Verifies whether a Firebase-authenticated user holds server-trusted admin authority
 * (custom token claim `admin === true` or `/admins/{uid}` Firestore allow-list membership).
 */
export const verifyFirebaseAdminClaims = async (firebaseUser) => {
  if (!firebaseUser?.uid) return false;
  try {
    const tokenResult = await getIdTokenResult(firebaseUser);
    if (tokenResult?.claims?.admin === true) return true;
  } catch {
    // Fall back to Firestore allow-list check below
  }
  return await checkIsFirestoreAdmin(firebaseUser.uid);
};

/**
 * Authenticate administrator into the Skill Swap Admin Control Center.
 * Production builds always enforce Firebase Auth + server-trusted claims or `/admins/{uid}`.
 * Demo fallback is strictly disabled unless `isDemoAuthEnabled` is true (non-production explicit opt-in).
 *
 * @param {string} email
 * @param {string} password
 * @param {{ demoEnabled?: boolean, firebaseReady?: boolean, authClient?: object }} [options]
 * @returns {Promise<object>} Verified admin metadata
 */
export const loginAdmin = async (email, password, options = {}) => {
  const cleanEmail = (email || '').trim().toLowerCase();
  const demoAllowed = options.demoEnabled ?? isDemoAuthEnabled;
  const firebaseReady = options.firebaseReady ?? isFirebaseConfigured;
  const authClient = options.authClient !== undefined ? options.authClient : auth;

  if (!cleanEmail.startsWith('admin@')) {
    throw new Error('Access denied: this login is only for Skill Swap administrators.');
  }
  if (!password) {
    throw new Error('Administrator password is required.');
  }

  // Live / production path: fail closed if Firebase is missing or credentials fail
  if (!demoAllowed) {
    if (!authClient || !firebaseReady) {
      throw new Error('Administrative authentication service is not configured. Demo login is disabled.');
    }
    const cred = await signInWithEmailAndPassword(authClient, cleanEmail, password);
    const authorized = await verifyFirebaseAdminClaims(cred.user);
    if (!authorized) {
      await signOut(authClient).catch(() => {});
      throw new Error('Access Denied: This account does not have verified administrator privileges.');
    }
    return {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName || 'Administrator',
      role: 'admin',
      isAdmin: true,
      isDemo: false,
      authenticatedAt: new Date().toISOString(),
    };
  }

  // Explicit dev-only opt-in (`VITE_ENABLE_DEMO_AUTH=true` outside production builds)
  if (authClient && firebaseReady) {
    try {
      const cred = await signInWithEmailAndPassword(authClient, cleanEmail, password);
      const authorized = await verifyFirebaseAdminClaims(cred.user);
      if (!authorized) {
        await signOut(authClient).catch(() => {});
        throw new Error('Access Denied: This account is not on the administrator allow-list.');
      }
      return {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName || 'Administrator',
        role: 'admin',
        isAdmin: true,
        isDemo: false,
        authenticatedAt: new Date().toISOString(),
      };
    } catch (err) {
      if (usingEmulators) {
        throw err;
      }
      console.log('Admin Firebase login fallback note (dev demo opt-in only):', err.message);
    }
  }

  const validDemoPass = ['admin', 'admin123', 'admin@mccblr', 'mccadmin'].includes(password);
  if (!validDemoPass) {
    throw new Error('Invalid administrative password.');
  }

  // Memory-only dev preview session (never saved to localStorage)
  return {
    uid: 'mcc_admin_demo_preview',
    email: cleanEmail,
    displayName: 'Administrator (Dev Demo)',
    role: 'admin',
    department: 'Academic Affairs & IT Coordination',
    isAdmin: true,
    isDemo: true,
    authenticatedAt: new Date().toISOString(),
  };
};

const buildVerificationActionSettings = () => {
  if (typeof window === 'undefined') return undefined;
  return {
    url: `${window.location.origin}/verify-email`,
    handleCodeInApp: false,
  };
};

export const savePendingRegistrationMeta = (uid, meta = {}) => {
  if (!uid || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${PENDING_REG_PREFIX}${uid}`, JSON.stringify(meta));
  } catch (err) {
    console.warn('Could not store pending registration metadata:', err);
  }
};

export const getPendingRegistrationMeta = (uid) => {
  if (!uid || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${PENDING_REG_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearPendingRegistrationMeta = (uid) => {
  if (!uid || typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(`${PENDING_REG_PREFIX}${uid}`);
  } catch {}
};

/**
 * Register a new student using Firebase Auth and send email verification.
 * Firestore profile initialization is deferred until the email is genuinely verified.
 *
 * @param {string} email - Student's college email
 * @param {string} password - Minimum 6 characters
 * @param {object} metadata - Student metadata: { fullName, course, year }
 * @returns {Promise<object>} - { user, requiresVerification }
 */
export const registerStudent = async (email, password, metadata = {}) => {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized. Please verify your .env credentials.');
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (isReservedAdminEmail(cleanEmail)) {
    throw new Error('This address is reserved for the site admin. Please use your student email.');
  }
  if (!isValidCollegeEmail(cleanEmail)) {
    throw new Error(`Please use your college email (ending in ${ALLOWED_EMAIL_HINT}).`);
  }

  // 1. Create the Firebase Authentication account
  const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const user = userCredential.user;

  // 2. Set Firebase displayName on the auth profile
  const cleanName = (metadata.fullName || '').trim();
  if (cleanName) {
    try {
      await updateProfile(user, { displayName: cleanName });
    } catch (profileErr) {
      console.warn('Notice: Display name could not be updated on Firebase Auth:', profileErr);
    }
  }

  // 3. Persist pending profile metadata locally so profile initialization after verification preserves course/year
  savePendingRegistrationMeta(user.uid, {
    fullName: cleanName || user.displayName || 'Student',
    email: user.email || cleanEmail,
    course: metadata.course || 'BCA (Bachelor of Computer Applications)',
    year: metadata.year || '3rd Year (Sem 5-6)',
  });

  // 4. Send Firebase email verification link before any Firestore profile write
  await sendEmailVerification(user, buildVerificationActionSettings());

  return { user, requiresVerification: !user.emailVerified };
};

/**
 * Resend Firebase email verification to the signed-in user.
 */
export const resendVerificationEmail = async (user = null) => {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  const targetUser = user || auth.currentUser;
  if (!targetUser) {
    throw new Error('Please sign in first so we can resend your verification link.');
  }
  await sendEmailVerification(targetUser, buildVerificationActionSettings());
};

/**
 * Reload the Firebase Auth user and force-refresh their ID token so the
 * latest `email_verified` claim is available to Firestore Security Rules.
 */
export const refreshVerifiedUser = async (user = null) => {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  const targetUser = user || auth.currentUser;
  if (!targetUser) return null;
  await reload(targetUser);
  await targetUser.getIdToken(true);
  return auth.currentUser || targetUser;
};

/**
 * Apply an incoming Firebase email verification action code (`oobCode`) and
 * refresh the signed-in user's token if present.
 */
export const verifyEmailActionCode = async (oobCode) => {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  if (!oobCode) {
    throw new Error('Missing verification code.');
  }
  await applyActionCode(auth, oobCode);
  if (auth.currentUser) {
    await refreshVerifiedUser(auth.currentUser);
  }
  return auth.currentUser || null;
};

/**
 * Idempotently initialize the Firestore student profile (`users/{uid}`) ONLY after
 * confirming the user's email is genuinely verified and refreshing their ID token.
 * Returns null when this browser doesn't know the course and year chosen at sign-up,
 * for example on a second device. The verify page then asks for them.
 */
export const ensureVerifiedStudentProfile = async (user = null, metadata = {}) => {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  let targetUser = user || auth.currentUser;
  if (!targetUser?.uid) {
    throw new Error('Authenticated user is required to initialize a student profile.');
  }

  targetUser = await refreshVerifiedUser(targetUser);
  if (!targetUser?.emailVerified) {
    throw new Error('Please verify your college email address before setting up your profile.');
  }

  // Check if profile already exists (idempotent recovery)
  const existing = await getUserProfile(targetUser.uid, true);
  if (existing && !existing.isDemo) {
    clearPendingRegistrationMeta(targetUser.uid);
    saveStoredUserProfile(existing);
    return existing;
  }

  const pending = getPendingRegistrationMeta(targetUser.uid) || {};
  const course = metadata.course || pending.course;
  const year = metadata.year || pending.year;
  if (!course || !year) return null; // never make them up

  const created = await createUserProfile(targetUser.uid, {
    fullName: metadata.fullName || pending.fullName || targetUser.displayName || 'Student',
    email: targetUser.email || pending.email || '',
    course,
    year,
  });

  // Confirm the write actually persisted in Firestore
  const confirmed = await getUserProfile(targetUser.uid);
  if (!confirmed || confirmed.isDemo) {
    throw new Error('Profile initialization could not be confirmed in Cloud Firestore.');
  }

  clearPendingRegistrationMeta(targetUser.uid);
  saveStoredUserProfile(confirmed);
  return confirmed || created;
};

/**
 * Sign in an existing student using Firebase Auth
 * 
 * @param {string} email 
 * @param {string} password 
 * @returns {Promise<object>} User credential
 */
export const loginStudent = async (email, password, { remember = true } = {}) => {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized. Please verify your .env credentials.');
  }
  // On a shared computer the sign-in is forgotten when the tab closes. Otherwise it's kept where
  // Firebase looks first: from anywhere else, a second tab moves it there and signs this one out.
  await setPersistence(auth, remember ? indexedDBLocalPersistence : browserSessionPersistence);
  return await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
};

/**
 * Sign out current student using Firebase Auth
 * 
 * @returns {Promise<void>}
 */
export const logoutStudent = async () => {
  if (!auth) {
    return Promise.resolve();
  }
  return await signOut(auth);
};

/**
 * Dispatch password reset instructions via Firebase Auth
 * 
 * @param {string} email 
 * @returns {Promise<void>}
 */
export const resetStudentPassword = async (email) => {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized. Please verify your .env credentials.');
  }
  return await sendPasswordResetEmail(auth, email.trim());
};

/**
 * Subscribe to Firebase Auth state changes
 * 
 * @param {function} callback 
 * @returns {function} Unsubscribe listener
 */
export const subscribeToAuth = (callback) => {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};

/**
 * Converts Firebase error codes to friendly, student-facing messages
 * 
 * @param {Error|object} error 
 * @returns {string} Friendly error description
 */
export const mapFirebaseAuthError = (error) => {
  if (!error) return 'An unexpected error occurred. Please try again.';

  const code = error.code || '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in to verify your email or complete your profile.';
    
    case 'auth/expired-action-code':
      return 'This email verification link has expired. Please request a new verification email.';

    case 'auth/invalid-action-code':
      return 'This email verification link is invalid or has already been used.';
    
    case 'auth/invalid-email':
      return 'Please enter a valid college email address format.';
    
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      if (usingEmulators) {
        return 'That email and password aren’t in the local demo database. Pick a demo account below, or register. Your real Skill Swap account only exists on the live site.';
      }
      return 'Incorrect college email or password. Please verify your credentials and try again.';
    
    case 'auth/weak-password':
      return 'Your password is too weak. Please use at least 6 characters.';
    
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Access to this account has been temporarily disabled for security. Please try again later or reset your password.';
    
    case 'auth/network-request-failed':
      if (usingEmulators) {
        return 'Can’t reach the local demo database. Start it with start-demo.bat (or npm run emulators) and try again.';
      }
      return 'Network connectivity error. Please check your internet connection.';
    
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console. Please enable Email/Password provider under Authentication.';
    
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return 'Firebase API key in .env is not yet configured or is invalid. Please verify your Firebase project credentials in .env.';

    default:
      if (code && code.includes('api-key-not-valid')) {
        return 'Firebase API key in .env is not yet configured or is invalid. Please verify your Firebase project credentials in .env.';
      }
      if (error.message && typeof error.message === 'string') {
        // If it's a custom or descriptive error without technical jargon
        if (error.message.includes('network') || error.message.includes('fetch')) {
          return 'Network error connecting to authentication services. Please verify your connection.';
        }
        return error.message;
      }
      return 'Authentication could not be completed. Please try again.';
  }
};
