import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppDataProvider } from './context/AppDataContext';
import { ProtectedRoute, PublicOnlyRoute, AdminRoute } from './components/common/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import AppShell from './layouts/AppShell';
import { Spinner } from './components/ui/primitives';

// Public pages load eagerly (first paint); app pages are code-split per route.
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';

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
    <Spinner size={22} />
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

                  {/* Public Auth routes (redirect to /dashboard if already logged in) */}
                  <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
                  <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />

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
