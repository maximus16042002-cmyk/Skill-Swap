import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  subscribeToAuth,
  loginStudent,
  registerStudent,
  logoutStudent,
  resetStudentPassword,
  resendVerificationEmail,
  refreshVerifiedUser,
  verifyEmailActionCode,
  ensureVerifiedStudentProfile,
  getStoredUserProfile,
  saveStoredUserProfile,
  clearAdminSession,
  loginAdmin,
  verifyFirebaseAdminClaims,
  isReservedAdminEmail,
} from '../services/authService.js';
import {
  getUserProfile,
  subscribeToUserProfile,
  touchLastActive,
} from '../services/firestoreService.js';
import { isFirebaseConfigured, isDemoAuthEnabled } from '../services/firebase.js';

const AuthContext = createContext(null);

const ACTIVITY_THROTTLE_MS = 10 * 60 * 1000;

const recordActivity = (uid) => {
  try {
    const key = `skillswap_active_${uid}`;
    const last = Number(localStorage.getItem(key) || 0);
    if (Date.now() - last < ACTIVITY_THROTTLE_MS) return;
    localStorage.setItem(key, String(Date.now()));
  } catch (e) {
    // storage unavailable: still record
  }
  touchLastActive(uid);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  // Admin authority is never hydrated from localStorage/sessionStorage.
  const [adminSession, setAdminSession] = useState(null);
  const [isFirestoreAdmin, setIsFirestoreAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);

  useEffect(() => {
    clearAdminSession();
  }, []);

  /**
   * Refetches the authenticated student's profile directly from Cloud Firestore
   */
  const refreshUserProfile = useCallback(async (targetUid = null) => {
    const uid = targetUid || currentUser?.uid;
    if (!uid) return null;

    try {
      setProfileLoading(true);
      const firestoreData = await getUserProfile(uid);

      if (firestoreData) {
        setUserProfile(firestoreData);
        saveStoredUserProfile(firestoreData);
        return firestoreData;
      }
      return null;
    } catch (err) {
      console.warn('Notice: Could not refresh Firestore profile:', err.message);
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, [currentUser?.uid]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      if (firebaseUser) {
        setCurrentUser(firebaseUser);
        setProfileLoading(true);

        // Show the cached profile straight away
        const cached = getStoredUserProfile(firebaseUser.uid);
        if (cached) {
          setUserProfile(cached);
        }
        // Administrator accounts are not students: no profile, no directory entry.
        if (isReservedAdminEmail(firebaseUser.email)) {
          setUserProfile(null);
          setProfileLoading(false);
          // Finish this check before routes render, or refreshing /admin lands on its sign-in page.
          setIsFirestoreAdmin(await verifyFirebaseAdminClaims(firebaseUser));
          setLoading(false);
          return;
        }

        // Auth state is known — let routes render now; the profile streams in below.
        setLoading(false);

        // Student signed in — clear any leftover demo admin session from storage
        clearAdminSession();
        setAdminSession(null);
        setProfileError(null);

        // Unverified student accounts must verify their email before Firestore profile initialization
        if (!firebaseUser.emailVerified) {
          setUserProfile(null);
          setProfileLoading(false);
          return;
        }

        try {
          // Then load the real profile from users/{uid}
          const firestoreDoc = await getUserProfile(firebaseUser.uid);

          if (firestoreDoc && !firestoreDoc.isDemo) {
            setUserProfile(firestoreDoc);
            saveStoredUserProfile(firestoreDoc);
          } else {
            // Verified user missing Firestore profile (new verification or incomplete account recovery)
            const initializedDoc = await ensureVerifiedStudentProfile(firebaseUser);
            setUserProfile(initializedDoc);
          }
        } catch (firestoreErr) {
          console.warn('Could not load or initialize verified Firestore profile:', firestoreErr.message);
          setUserProfile(cached); // it couldn't be read, but a student with a saved profile still has one
          setProfileError(firestoreErr.message || 'Could not initialize your student profile.');
        } finally {
          setProfileLoading(false);
        }

        verifyFirebaseAdminClaims(firebaseUser).then(setIsFirestoreAdmin);
        recordActivity(firebaseUser.uid);
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setProfileError(null);
        setIsFirestoreAdmin(false);
        setProfileLoading(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Keep the profile live: edits from another tab/device appear instantly.
  useEffect(() => {
    if (!currentUser?.uid) return undefined;
    return subscribeToUserProfile(currentUser.uid, (data) => {
      if (data) {
        setUserProfile(data);
        saveStoredUserProfile(data);
      }
    });
  }, [currentUser?.uid]);

  /**
   * Log in student using Firebase Auth
   */
  const login = async (email, password, options) => {
    clearAdminSession();
    setAdminSession(null);
    const cred = await loginStudent(email, password, options);
    if (cred?.user) {
      const cached = getStoredUserProfile(cred.user.uid);
      if (cached) {
        setUserProfile(cached);
      } else if (cred.user.emailVerified && !isReservedAdminEmail(cred.user.email)) {
        setProfileLoading(true);
      }
      setCurrentUser(cred.user);
      setLoading(false);
      if (cred.user.emailVerified && !isReservedAdminEmail(cred.user.email)) {
        try {
          const existing = await getUserProfile(cred.user.uid);
          if (existing && !existing.isDemo) {
            setUserProfile(existing);
            saveStoredUserProfile(existing);
          } else {
            const initialized = await ensureVerifiedStudentProfile(cred.user);
            setUserProfile(initialized);
          }
        } catch (err) {
          setProfileError(err.message || 'Could not initialize your student profile.');
        } finally {
          setProfileLoading(false);
        }
      }
    }
    return cred;
  };

  /**
   * Register student using Firebase Auth & dispatch verification email
   */
  const register = async (email, password, metadata = {}) => {
    const result = await registerStudent(email, password, metadata);
    setCurrentUser(result.user);
    setUserProfile(null);
    setProfileError(null);
    return result;
  };

  /**
   * Resend verification email for the currently signed-in student
   */
  const resendVerification = async () => {
    // The services use Firebase's own signed-in user. `currentUser` here can be a
    // plain copy, which can't be refreshed or sent an email.
    return await resendVerificationEmail();
  };

  /**
   * Reload Firebase user, refresh ID token, and initialize Firestore profile if verified
   */
  const checkVerificationAndCompleteProfile = async (metadata = {}) => {
    setProfileError(null);
    const refreshed = await refreshVerifiedUser();
    if (refreshed) setCurrentUser({ ...refreshed });
    if (!refreshed?.emailVerified) {
      return { verified: false, profile: null };
    }
    setProfileLoading(true);
    try {
      const profile = await ensureVerifiedStudentProfile(refreshed, metadata);
      setUserProfile(profile);
      return { verified: true, profile };
    } catch (err) {
      setProfileError(err.message || 'Could not initialize your student profile.');
      throw err;
    } finally {
      setProfileLoading(false);
    }
  };

  /**
   * Apply a Firebase email verification oobCode and initialize profile if signed in
   */
  const applyVerificationCode = async (oobCode) => {
    const user = await verifyEmailActionCode(oobCode);
    if (user) {
      setCurrentUser({ ...user });
      if (user.emailVerified) {
        const profile = await ensureVerifiedStudentProfile(user);
        setUserProfile(profile);
        return { verified: true, signedIn: true, profile };
      }
    }
    return { verified: true, signedIn: Boolean(user), profile: null };
  };

  /**
   * Complete Sign out: logs out student AND clears administrator session
   */
  const logout = async () => {
    // 1. Immediately reset state in memory so isAuthenticated is synchronously false
    clearAdminSession();
    setAdminSession(null);
    setIsFirestoreAdmin(false);
    setCurrentUser(null);
    setUserProfile(null);

    // 2. Clear relevant session & cached profiles from browser storage
    try {
      sessionStorage.clear();
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('skillswap_profile_') || key === 'skillswap_admin_session' || key === 'skillswap_user')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch (e) {
      console.warn('Storage cleanup warning:', e);
    }

    // 3. Complete Firebase signOut with timeout protection so slow network never hangs
    try {
      await Promise.race([
        logoutStudent(),
        new Promise((resolve) => setTimeout(resolve, 800))
      ]);
    } catch (err) {
      console.warn('Firebase signOut error:', err);
    }
  };

  /**
   * Send password reset email
   */
  const resetPassword = async (email) => {
    return await resetStudentPassword(email);
  };

  /**
   * Optimistically update current student profile state and cache
   */
  const updateLocalProfile = (updatedFields) => {
    if (!currentUser) return;
    setUserProfile((prev) => {
      const updated = {
        ...(prev || {}),
        ...updatedFields,
        uid: currentUser.uid,
        email: currentUser.email,
      };
      saveStoredUserProfile(updated);
      return updated;
    });
  };

  /**
   * Log in administrator session
   */
  const loginAsAdmin = async (email, password) => {
    const session = await loginAdmin(email, password);
    if (session?.isDemo && isDemoAuthEnabled) {
      setAdminSession(session);
    } else if (!session?.isDemo) {
      setIsFirestoreAdmin(true);
    }
    return session;
  };

  /**
   * Log out administrator session completely
   */
  const logoutAdmin = async () => {
    clearAdminSession();
    setAdminSession(null);
    setIsFirestoreAdmin(false);
    setCurrentUser(null);
    setUserProfile(null);

    try {
      sessionStorage.clear();
      localStorage.removeItem('skillswap_admin_session');
    } catch (e) {}

    try {
      await Promise.race([
        logoutStudent(),
        new Promise((resolve) => setTimeout(resolve, 800))
      ]);
    } catch (err) {
      console.warn('Firebase signOut error:', err);
    }
  };

  const allowLocalDemoAdmin = isDemoAuthEnabled;
  const isAdmin = isFirestoreAdmin || (allowLocalDemoAdmin && Boolean(adminSession?.isDemo));
  const isStudentAccount = Boolean(currentUser && !isReservedAdminEmail(currentUser.email));
  const isEmailVerified = Boolean(currentUser?.emailVerified);
  const needsEmailVerification = Boolean(isStudentAccount && !isEmailVerified);
  const needsProfileRecovery = Boolean(isStudentAccount && isEmailVerified && !profileLoading && !userProfile);
  const isStudentReady = Boolean(isStudentAccount && isEmailVerified && userProfile);

  const value = {
    currentUser,
    user: currentUser, // convenient alias
    userProfile,
    adminSession: allowLocalDemoAdmin ? adminSession : null,
    isAdmin,
    isFirestoreAdmin,
    loading,
    profileLoading,
    profileError,
    isEmailVerified,
    needsEmailVerification,
    needsProfileRecovery,
    isStudentReady,
    isAuthenticated: Boolean(currentUser) || (allowLocalDemoAdmin && Boolean(adminSession?.isDemo)),
    login,
    register,
    logout,
    resetPassword,
    resendVerification,
    checkVerificationAndCompleteProfile,
    applyVerificationCode,
    refreshUserProfile,
    updateLocalProfile,
    loginAsAdmin,
    logoutAdmin,
    isFirebaseConfigured,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
