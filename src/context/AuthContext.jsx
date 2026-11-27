import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  subscribeToAuth,
  loginStudent,
  registerStudent,
  logoutStudent,
  resetStudentPassword,
  getStoredUserProfile,
  saveStoredUserProfile,
  getStoredAdminSession,
  clearAdminSession,
  loginAdmin,
  isReservedAdminEmail,
} from '../services/authService.js';
import {
  getUserProfile,
  createUserProfile,
  subscribeToUserProfile,
  touchLastActive,
} from '../services/firestoreService.js';
import { checkIsFirestoreAdmin } from '../services/announcementService.js';
import { isFirebaseConfigured } from '../services/firebase.js';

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
  const [adminSession, setAdminSession] = useState(() => getStoredAdminSession());
  const [isFirestoreAdmin, setIsFirestoreAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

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
    // Subscribe to Firebase Auth state listener
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      if (firebaseUser) {
        setCurrentUser(firebaseUser);
        setProfileLoading(true);

        // Immediate optimistic hydration from local cache
        const cached = getStoredUserProfile(firebaseUser.uid);
        if (cached) {
          setUserProfile(cached);
        }
        // Auth state is known — let routes render now; the profile streams in below.
        setLoading(false);

        // Administrator accounts are not students: no profile, no directory entry.
        if (isReservedAdminEmail(firebaseUser.email)) {
          setUserProfile(null);
          setProfileLoading(false);
          checkIsFirestoreAdmin(firebaseUser.uid).then(setIsFirestoreAdmin);
          return;
        }

        // Student signed in — clear any leftover demo admin session from storage
        clearAdminSession();
        setAdminSession(null);

        try {
          // Authoritative fetch from Cloud Firestore: users/{uid}
          const firestoreDoc = await getUserProfile(firebaseUser.uid);

          if (firestoreDoc) {
            setUserProfile(firestoreDoc);
            saveStoredUserProfile(firestoreDoc);
          } else {
            // Gracefully initialize missing profile if document does not exist yet
            const newDoc = await createUserProfile(firebaseUser.uid, {
              fullName: firebaseUser.displayName || 'Carmel Student',
              email: firebaseUser.email || '',
              course: 'BCA (Bachelor of Computer Applications)',
              year: '3rd Year (Sem 5-6)',
            });
            setUserProfile(newDoc);
            saveStoredUserProfile(newDoc);
          }
        } catch (firestoreErr) {
          console.warn('Could not load Firestore profile on auth state change:', firestoreErr.message);
          // If offline or permission error, maintain cached profile
          if (!cached) {
            const fallback = {
              uid: firebaseUser.uid,
              fullName: firebaseUser.displayName || 'Carmel Student',
              email: firebaseUser.email,
              course: 'BCA (Bachelor of Computer Applications)',
              year: '3rd Year (Sem 5-6)',
              skillsToTeach: [],
              skillsToLearn: [],
              interests: [],
              bio: '',
              availability: { days: [], preferredTime: '' },
              createdAt: new Date().toISOString(),
            };
            setUserProfile(fallback);
          }
        } finally {
          setProfileLoading(false);
        }

        checkIsFirestoreAdmin(firebaseUser.uid).then(setIsFirestoreAdmin);
        recordActivity(firebaseUser.uid);
      } else {
        setCurrentUser(null);
        setUserProfile(null);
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
  const login = async (email, password) => {
    clearAdminSession();
    setAdminSession(null);
    const cred = await loginStudent(email, password);
    if (cred?.user) {
      setCurrentUser(cred.user);
      const cached = getStoredUserProfile(cred.user.uid);
      if (cached) setUserProfile(cached);
      setLoading(false);
      refreshUserProfile(cred.user.uid);
    }
    return cred;
  };

  /**
   * Register student using Firebase Auth & create Firestore profile
   */
  const register = async (email, password, metadata = {}) => {
    const { user, profile } = await registerStudent(email, password, metadata);
    setCurrentUser(user);
    setUserProfile(profile);
    return user;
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
    setAdminSession(session);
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

  const isAdmin = Boolean(adminSession) || isFirestoreAdmin;

  const value = {
    currentUser,
    user: currentUser, // convenient alias
    userProfile,
    adminSession,
    isAdmin,
    isFirestoreAdmin,
    loading,
    profileLoading,
    isAuthenticated: Boolean(currentUser) || Boolean(adminSession),
    login,
    register,
    logout,
    resetPassword,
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
