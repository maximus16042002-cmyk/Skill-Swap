import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader2, Repeat } from 'lucide-react';
import { APP_NAME, COLLEGE_NAME } from '../../utils/constants';
import { isReservedAdminEmail } from '../../services/authService';

/**
 * Loading screen rendered while Firebase determines initial session state
 */
const AuthLoadingScreen = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 transition-colors">
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white flex items-center justify-center shadow-lg shadow-brand-900/30 ring-1 ring-gold-500/30 mb-4 animate-pulse">
        <Repeat size={24} />
      </div>
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
        <Loader2 size={16} className="animate-spin text-brand-600 dark:text-brand-400" />
        <span>Verifying {COLLEGE_NAME} Session...</span>
      </div>
      <p className="text-xs text-slate-400 dark:text-slate-500">
        Connecting to {APP_NAME} secure authentication
      </p>
    </div>
  );
};

/**
 * ProtectedRoute: Enforces authentication for protected student routes
 * If unauthenticated, redirects to /login preserving target location in state
 */
export const ProtectedRoute = ({ children }) => {
  const {
    isAuthenticated,
    loading,
    profileLoading,
    currentUser,
    adminSession,
    needsEmailVerification,
    needsProfileRecovery,
  } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Administrator sessions (demo or admin@ accounts) have no student profile.
  if ((!currentUser && adminSession) || isReservedAdminEmail(currentUser?.email)) {
    return <Navigate to="/admin" replace />;
  }

  // Unverified students cannot access student routes until email verification completes
  if (needsEmailVerification) {
    return <Navigate to="/verify-email" state={{ from: location }} replace />;
  }

  if (profileLoading) {
    return <AuthLoadingScreen />;
  }

  // Verified students whose Firestore profile is incomplete must complete recovery first
  if (needsProfileRecovery) {
    return <Navigate to="/verify-email" state={{ from: location, recovery: true }} replace />;
  }

  return children ? children : <Outlet />;
};

/**
 * PublicOnlyRoute: For /login and /register
 * Only redirects to /dashboard when the student is verified and profile-ready (or admin).
 */
export const PublicOnlyRoute = ({ children }) => {
  const { isStudentReady, isAdmin, loading, needsEmailVerification, needsProfileRecovery } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (needsEmailVerification || needsProfileRecovery) {
    return <Navigate to="/verify-email" replace />;
  }

  // If navigating from an explicit sign out action, render public auth screen immediately
  if ((isStudentReady || isAdmin) && !location.state?.fromLogout) {
    return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />;
  }

  return children ? children : <Outlet />;
};

/**
 * AdminRoute: Restricts access to authenticated administrators
 * If not admin, redirects to /admin/login
 */
export const AdminRoute = ({ children }) => {
  const { isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children ? children : <Outlet />;
};

export default ProtectedRoute;
