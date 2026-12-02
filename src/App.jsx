import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppDataProvider } from './context/AppDataContext';
import { ProtectedRoute, PublicOnlyRoute, AdminRoute } from './components/common/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import AppShell from './layouts/AppShell';

// Eager first-paint pages
import LandingPage from './pages/LandingPage';
import NotFoundPage from './pages/NotFoundPage';

// Code-split route pages
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const DiscoverPage = lazy(() => import('./pages/DiscoverPage'));
const StudentProfilePage = lazy(() => import('./pages/StudentProfilePage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const RequestsPage = lazy(() => import('./pages/RequestsPage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const SessionsPage = lazy(() => import('./pages/SessionsPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

const PageFallback = () => (
  <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
    <div role="status" className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" aria-label="Loading..." />
  </div>
);

const StudentApp = () => (
  <ProtectedRoute>
    <AppDataProvider>
      <AppShell />
    </AppDataProvider>
  </ProtectedRoute>
);

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  {/* Public Landing route (always accessible) */}
                  <Route path="/" element={<LandingPage />} />

                  {/* Public Auth routes (redirect to /dashboard if already logged in & verified) */}
                  <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
                  <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />

                  {/* Protected student app — persistent shell with live data */}
                  <Route element={<StudentApp />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/discover" element={<DiscoverPage />} />
                    <Route path="/student/:uid" element={<StudentProfilePage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/requests" element={<RequestsPage />} />
                    <Route path="/messages" element={<MessagesPage />} />
                    <Route path="/messages/:conversationId" element={<MessagesPage />} />
                    <Route path="/sessions" element={<SessionsPage />} />
                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                    <Route path="/achievements" element={<AchievementsPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                  </Route>

                  {/* Administrative Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
                  <Route path="/admin/dashboard" element={<Navigate to="/admin" replace />} />

                  {/* 404 Catch-all */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
