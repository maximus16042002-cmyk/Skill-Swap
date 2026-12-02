import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Lock, 
  Mail, 
  ArrowRight, 
  GraduationCap, 
  AlertCircle, 
  Sparkles,
  KeyRound,
  ArrowLeft
} from 'lucide-react';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Card from '../components/common/Card';
import PublicLayout from '../layouts/PublicLayout';
import { 
  APP_NAME, 
  COLLEGE_NAME, 
  ADMIN_CONFIG 
} from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { isDemoAuthEnabled, usingEmulators } from '../services/firebase';

// Emulator mode signs in as the seeded allow-listed admin (live data).
const DEMO_ADMIN_PASSWORD = usingEmulators ? 'admin12345' : 'admin123';
const SHOW_DEMO_ADMIN = isDemoAuthEnabled;

const AdminLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { loginAsAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = location.state?.from?.pathname || '/admin';

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please provide the authorized administrator email.');
      return;
    }

    if (!password) {
      setError('Please provide the administrative security password.');
      return;
    }

    setIsLoading(true);

    try {
      await loginAsAdmin(email.trim(), password);
      navigate(fromLocation, { replace: true });
    } catch (err) {
      console.error('Admin login error:', err);
      setError(err.message || 'Administrative authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick Demo Pre-fill for classroom evaluation
  const handleQuickDemoFill = () => {
    setEmail(ADMIN_CONFIG.email);
    setPassword(DEMO_ADMIN_PASSWORD);
    setError('');
  };

  // Immediate 1-click evaluation access
  const handleInstantDemoLogin = async () => {
    setIsLoading(true);
    setError('');
    try {
      await loginAsAdmin(ADMIN_CONFIG.email, DEMO_ADMIN_PASSWORD);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Direct bypass failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Collegiate ambient atmospheric security glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-tr from-brand-600/15 via-carmel-600/15 to-gold-500/15 blur-3xl pointer-events-none rounded-full" />
        <div className="absolute bottom-10 left-10 w-72 h-72 bg-carmel-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-md w-full space-y-6 relative z-10">
          
          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white shadow-lg shadow-brand-900/40 mb-4 ring-2 ring-gold-500/40">
              <ShieldAlert size={28} className="text-amber-300" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50/80 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold mb-3 backdrop-blur-xs">
              <KeyRound size={13} className="text-amber-600 dark:text-amber-400" />
              <span>Privileged Access Only</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Administrative Console
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {COLLEGE_NAME} • Moderation, Override & Supervision
            </p>
          </div>

          <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-2xl p-7 sm:p-9 relative">
            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-2xl bg-rose-50/90 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2.5 shadow-2xs"
              >
                <AlertCircle size={17} className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold block mb-0.5">Authorization Error</span>
                  <span>{error}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <Input
                label="Admin College Email"
                id="admin-email"
                type="email"
                required
                icon={Mail}
                placeholder={ADMIN_CONFIG.email}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                helperText="Official MCC IT / Department Administrator ID"
              />

              <Input
                label="Master Security Password"
                id="admin-password"
                type="password"
                required
                icon={Lock}
                showPasswordToggle={true}
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />

              {/* Quick Preset Buttons for Class Presentation (demo/emulator only) */}
              {SHOW_DEMO_ADMIN && (
                <div className="pt-1 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={handleQuickDemoFill}
                    className="text-brand-600 dark:text-brand-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles size={13} />
                    Auto-fill demo credentials
                  </button>
                </div>
              )}

              {/* Primary Admin Sign In */}
              <Button
                type="submit"
                size="lg"
                loading={isLoading}
                disabled={isLoading}
                className="w-full justify-center shadow-lg shadow-brand-900/30 mt-2 bg-gradient-to-r from-brand-700 via-brand-600 to-carmel-600 hover:from-brand-800 hover:to-carmel-700 text-white border-0"
              >
                Access Admin Control Center
                <ArrowRight size={17} />
              </Button>
            </form>

            {/* Instant Demo Evaluation Button (demo/emulator only) */}
            {SHOW_DEMO_ADMIN && (
              <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleInstantDemoLogin}
                  className="w-full py-2.5 px-3 rounded-2xl border border-dashed border-brand-300 dark:border-brand-700 bg-brand-50/60 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 text-xs font-bold hover:bg-brand-100/60 dark:hover:bg-brand-900/60 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <ShieldCheck size={16} className="text-brand-600 dark:text-brand-400" />
                  <span>Presentation Mode: Launch Admin Directly</span>
                </button>
              </div>
            )}

            {/* Link back to Student Portal */}
            <div className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
              <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                <ArrowLeft size={14} />
                Return to Student Portal
              </Link>
            </div>
          </div>

          {/* Security Notice */}
          <div className="text-center text-xs text-slate-500 dark:text-slate-400">
            Audit logging is active. All administrative overrides and status changes are permanently recorded.
          </div>

        </div>
      </div>
    </PublicLayout>
  );
};

export default AdminLoginPage;
