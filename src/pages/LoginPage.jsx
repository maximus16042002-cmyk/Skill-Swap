import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Mail, 
  Lock, 
  Repeat, 
  ArrowRight, 
  GraduationCap, 
  CheckCircle2, 
  AlertCircle,
  Info,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import PublicLayout from '../layouts/PublicLayout';
import { 
  APP_NAME, 
  COLLEGE_NAME, 
  ALLOWED_EMAIL_DOMAIN,
  ADMIN_CONFIG
} from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { mapFirebaseAuthError } from '../services/authService';
import { usingEmulators, isDemoAuthEnabled } from '../services/firebase';
import DemoModePanel from '../components/auth/DemoModePanel';
import { DEMO_PASSWORD, DEMO_ADMIN } from '../utils/demoAccounts';

// Emulator mode presets match scripts/seed-emulator.mjs accounts.
const DEMO_STUDENT_PASSWORD = usingEmulators ? 'skillswap123' : 'Student123!';
const DEMO_ADMIN_PASSWORD = usingEmulators ? 'admin12345' : 'admin123';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [firebaseError, setFirebaseError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [quickEmail, setQuickEmail] = useState('');
  
  // Forgot password modal state
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotError, setForgotError] = useState('');

  const { login, loginAsAdmin, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Return to requested protected page if user was redirected to /login
  const rawFrom = location.state?.from?.pathname;
  const fromLocation =
    rawFrom && !rawFrom.startsWith('/login') && !rawFrom.startsWith('/register') && !rawFrom.startsWith('/admin')
      ? rawFrom
      : '/dashboard';

  /**
   * Shared sign-in path for the form and the demo-mode quick buttons.
   * admin@ addresses go to the admin console; everyone else to the student app.
   */
  const performLogin = async (rawEmail, rawPassword) => {
    setFirebaseError('');
    const cleanEmail = String(rawEmail || '').trim().toLowerCase();

    if (!cleanEmail) {
      setFirebaseError('Please enter your Mount Carmel College email address.');
      return;
    }
    if (!rawPassword) {
      setFirebaseError('Please enter your account password.');
      return;
    }

    setIsLoading(true);
    try {
      if (cleanEmail.startsWith('admin@')) {
        await loginAsAdmin(cleanEmail, rawPassword);
        navigate('/admin', { replace: true, state: null });
      } else {
        const cred = await login(cleanEmail, rawPassword);
        if (cred?.user && !cred.user.emailVerified) {
          navigate('/verify-email', { replace: true, state: null });
        } else {
          navigate(fromLocation, { replace: true, state: null });
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      setFirebaseError(cleanEmail.startsWith('admin@') ? (err.message || 'Invalid administrator password.') : mapFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
      setQuickEmail('');
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    performLogin(email, password);
  };

  const quickLogin = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setQuickEmail(demoEmail);
    performLogin(demoEmail, demoPassword);
  };

  // Demo mode "Switch demo account" from the app menu lands here with the target account.
  // Keyed on the requested account (and the navigation key) because sign-out
  // first lands here via the route guard, then the switch request arrives.
  const switchHandled = useRef(null);
  const switchTarget = location.state?.switchTo;
  useEffect(() => {
    if (!usingEmulators || !switchTarget) return;
    const key = switchTarget + location.key;
    if (switchHandled.current === key) return;
    switchHandled.current = key;
    quickLogin(switchTarget, switchTarget === DEMO_ADMIN.email ? DEMO_ADMIN.password : DEMO_PASSWORD);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [switchTarget, location.key]);

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');

    if (!forgotEmail.trim()) {
      setForgotError('Please enter your college email address.');
      return;
    }

    if (!forgotEmail.includes('@')) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setForgotLoading(true);

    try {
      // Real Firebase sendPasswordResetEmail
      await resetPassword(forgotEmail.trim());
      setForgotSuccess(true);
    } catch (err) {
      console.error('Password reset error:', err);
      // For security, if user is not found, don't expose account presence
      if (err.code === 'auth/user-not-found') {
        setForgotSuccess(true);
      } else {
        setForgotError(mapFirebaseAuthError(err));
      }
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Inspo ambient atmospheric lighting */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-tr from-brand-600/15 via-carmel-600/15 to-gold-500/15 blur-3xl pointer-events-none rounded-full" />
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-md w-full space-y-6 relative z-10">
          
          {/* Brand & College Header */}
          <div className="text-center">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group" aria-label="Skill Swap Home">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white flex items-center justify-center shadow-lg shadow-brand-900/40 ring-1 ring-gold-500/30 group-hover:scale-105 group-hover:shadow-brand-900/50 transition-all duration-300">
                <Repeat size={24} className="group-hover:rotate-180 transition-transform duration-500 text-gold-300" />
              </div>
            </Link>
            
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50/80 dark:bg-brand-950/80 border border-brand-200/80 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold mb-3 backdrop-blur-xs">
              <GraduationCap size={14} className="text-brand-600 dark:text-brand-400" />
              <span>{COLLEGE_NAME} Student Portal</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Sign In to Skill Swap
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Access your college skill exchanges & learning network
            </p>
          </div>

          <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-2xl p-7 sm:p-9 relative">
            {/* Friendly Firebase Error Message */}
            {firebaseError && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-2xl bg-rose-50/90 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2.5 shadow-2xs"
              >
                <AlertCircle size={17} className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold block mb-0.5">Authentication Error</span>
                  <span>{firebaseError}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="College Email"
                id="login-email"
                type="email"
                required
                icon={Mail}
                placeholder={`student${ALLOWED_EMAIL_DOMAIN}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                helperText="Official Mount Carmel College email"
              />

              <Input
                label="Password"
                id="login-password"
                type="password"
                required
                icon={Lock}
                showPasswordToggle={true}
                placeholder="Enter your account password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />

              {/* Remember Me & Forgot Password UI */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-brand-600 focus:ring-brand-500"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotError('');
                    setForgotSuccess(false);
                    setIsForgotModalOpen(true);
                  }}
                  className="text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 font-semibold focus:outline-none"
                >
                  Forgot password?
                </button>
              </div>

              {usingEmulators ? (
                <DemoModePanel onSignIn={quickLogin} busyEmail={quickEmail} />
              ) : isDemoAuthEnabled ? (
                <>
              {/* Quick Fill Demo Presets for Presentations (dev opt-in only) */}
              <div className="p-2 sm:p-2.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/5 flex items-center justify-between text-xs backdrop-blur-xs">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 pl-1">
                  Demo Presets:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('ananya.sharma@mccblr.edu.in');
                      setPassword(DEMO_STUDENT_PASSWORD);
                      setFirebaseError('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-700 text-[11px] font-bold text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-slate-600 transition-colors border border-slate-200/60 dark:border-transparent shadow-2xs cursor-pointer"
                  >
                    <Sparkles size={11} className="text-amber-500" />
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(ADMIN_CONFIG.email);
                      setPassword(DEMO_ADMIN_PASSWORD);
                      setFirebaseError('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/80 text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900 transition-colors border border-rose-200/60 dark:border-rose-900/40 shadow-2xs cursor-pointer"
                  >
                    <ShieldAlert size={11} className="text-rose-500" />
                    Admin
                  </button>
                </div>
              </div>

                </>
              ) : null}

              {/* Primary Login Button */}
              <Button
                type="submit"
                size="lg"
                loading={isLoading}
                disabled={isLoading}
                className="w-full justify-center shadow-md shadow-brand-500/15 mt-2"
              >
                Sign In
                <ArrowRight size={17} />
              </Button>
            </form>

            {/* Link to Registration */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
              New to Skill Swap?{' '}
              <Link to="/register" className="font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300">
                Register as a student
              </Link>
            </div>

            {/* Link to Admin Portal */}
            <div className="mt-3 text-center">
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-300 transition-colors"
              >
                <span>Faculty / College Administrator Portal →</span>
              </Link>
            </div>
          </div>

          {/* Campus exclusivity reminder */}
          <div className="text-center text-xs text-slate-500 dark:text-slate-400">
            Platform exclusive to Mount Carmel College students & faculty.
          </div>

        </div>
      </div>

      {/* Forgot Password Modal (Connected to Firebase sendPasswordResetEmail) */}
      <Modal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        title="Reset Account Password"
        subtitle="We will dispatch reset instructions to your college email"
      >
        {forgotSuccess ? (
          <div className="text-center py-5 space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto shadow-2xs">
              <CheckCircle2 size={26} />
            </div>
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Reset Instructions Dispatched</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto leading-relaxed">
              If an account exists for <strong className="text-slate-800 dark:text-white">{forgotEmail}</strong>, password reset instructions have been sent via Firebase Authentication. Please check your inbox.
            </p>
            <div className="pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsForgotModalOpen(false)}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
            {forgotError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{forgotError}</span>
              </div>
            )}

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Enter your registered Mount Carmel College email address below. We'll send you a secure link to reset your password.
            </p>

            <Input
              label="College Email"
              id="forgot-email"
              type="email"
              required
              icon={Mail}
              placeholder={`student${ALLOWED_EMAIL_DOMAIN}`}
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsForgotModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={forgotLoading}
                disabled={forgotLoading}
              >
                Send Reset Link
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </PublicLayout>
  );
};

export default LoginPage;
