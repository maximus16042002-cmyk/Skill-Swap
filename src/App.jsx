import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppDataProvider } from './context/AppDataContext';
import { ProtectedRoute, PublicOnlyRoute, AdminRoute } from './components/common/ProtectedRoute';
import { LoadingMark } from './components/ui/Logo';
import ErrorBoundary from './components/common/ErrorBoundary';
import AppShell from './layouts/AppShell';
import { lazyPage } from './utils/lazyPage';

// Eager first-paint pages
import LandingPage from './pages/LandingPage';
import NotFoundPage from './pages/NotFoundPage';

// Code-split route pages
const LoginPage = lazyPage(() => import('./pages/LoginPage'));
// The verify page opens as soon as the account exists, while its email is still being sent. Load it
// with the sign-up page, so an update in between can't cause a reload that stops the email.
const RegisterPage = lazyPage(() => Promise.all([import('./pages/RegisterPage'), import('./pages/VerifyEmailPage')]).then(([page]) => page));
const VerifyEmailPage = lazyPage(() => import('./pages/VerifyEmailPage'));
const DashboardPage = lazyPage(() => import('./pages/DashboardPage'));
const DiscoverPage = lazyPage(() => import('./pages/DiscoverPage'));
const StudentProfilePage = lazyPage(() => import('./pages/StudentProfilePage'));
const ProfilePage = lazyPage(() => import('./pages/ProfilePage'));
const RequestsPage = lazyPage(() => import('./pages/RequestsPage'));
const MessagesPage = lazyPage(() => import('./pages/MessagesPage'));
const SessionsPage = lazyPage(() => import('./pages/SessionsPage'));
const LeaderboardPage = lazyPage(() => import('./pages/LeaderboardPage'));
const AchievementsPage = lazyPage(() => import('./pages/AchievementsPage'));
const NotificationsPage = lazyPage(() => import('./pages/NotificationsPage'));
const AdminLoginPage = lazyPage(() => import('./pages/AdminLoginPage'));
const AdminDashboardPage = lazyPage(() => import('./pages/AdminDashboardPage'));

const PageFallback = () => <LoadingMark className="min-h-[60vh]" />;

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
                  <Route path="/" element={<LandingPage />} />

                  {/* Logged-in, verified users get redirected to /dashboard */}
                  <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
                  <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />

                  {/* Student pages share one shell and one live data context */}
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

                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
                  <Route path="/admin/dashboard" element={<Navigate to="/admin" replace />} />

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
