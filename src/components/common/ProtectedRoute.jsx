import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingMark } from '../ui/Logo';
import { isReservedAdminEmail } from '../../services/authService';

const AuthLoadingScreen = () => <LoadingMark className="min-h-screen" />;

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
