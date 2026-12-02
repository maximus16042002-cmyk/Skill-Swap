import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  MailCheck,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  LogOut,
  ArrowRight,
  ShieldCheck,
  Repeat,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../context/AuthContext';
import { mapFirebaseAuthError } from '../services/authService';
import { COLLEGE_NAME, MCC_COURSES } from '../utils/constants';

const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    currentUser,
    isStudentReady,
    needsEmailVerification,
    needsProfileRecovery,
    profileError,
    resendVerification,
    checkVerificationAndCompleteProfile,
    applyVerificationCode,
    logout,
  } = useAuth();

  const oobCode = searchParams.get('oobCode');
  const mode = searchParams.get('mode');

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [codeVerifiedSignedOut, setCodeVerifiedSignedOut] = useState(false);

  // Recovery metadata form (used only when verified user has no cached metadata or Firestore profile)
  const [recoveryName, setRecoveryName] = useState(currentUser?.displayName || '');
  const [recoveryCourse, setRecoveryCourse] = useState(MCC_COURSES[0]);
  const [recoveryYear, setRecoveryYear] = useState('3rd Year (Sem 5-6)');

  // Redirect to dashboard once verified and Firestore profile is confirmed ready
  useEffect(() => {
    if (isStudentReady) {
      navigate('/dashboard', { replace: true });
    }
  }, [isStudentReady, navigate]);

  // Cooldown timer for resend button
  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Handle incoming Firebase email verification action link (?mode=verifyEmail&oobCode=...)
  useEffect(() => {
    if (!oobCode || (mode && mode !== 'verifyEmail')) return;
    let cancelled = false;

    const handleCode = async () => {
      setBusy(true);
      setErrorMessage('');
      setStatusMessage('Verifying your Mount Carmel College email link...');
      try {
        const result = await applyVerificationCode(oobCode);
        if (cancelled) return;
        if (result.signedIn && result.profile) {
          setStatusMessage('Email verified and profile initialized! Redirecting to your dashboard...');
          navigate('/dashboard', { replace: true });
        } else {
          setCodeVerifiedSignedOut(true);
          setStatusMessage('Your Mount Carmel College email has been verified! Please sign in to access your dashboard.');
        }
      } catch (err) {
        if (cancelled) return;
        setStatusMessage('');
        setErrorMessage(mapFirebaseAuthError(err));
      } finally {
        if (!cancelled) setBusy(false);
      }
    };

    handleCode();
    return () => {
      cancelled = true;
    };
  }, [oobCode, mode, applyVerificationCode, navigate]);

  const handleCheckVerification = async () => {
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = await checkVerificationAndCompleteProfile({
        fullName: recoveryName.trim() || currentUser?.displayName || 'Carmel Student',
        course: recoveryCourse,
        year: recoveryYear,
      });
      if (result.verified) {
        setStatusMessage('Email verified and profile ready! Redirecting...');
        navigate('/dashboard', { replace: true });
      } else {
        setErrorMessage('Your email is not verified yet. Please click the verification link in your inbox, then try again.');
      }
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await resendVerification();
      setResendCooldown(60);
      setStatusMessage(`Verification email sent to ${currentUser?.email}. Please check your inbox and spam folder.`);
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true, state: { fromLogout: true } });
  };

  const activeError = errorMessage || profileError;

  return (
    <PublicLayout minimal>
      <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-lg w-full space-y-6">
          <div className="text-center">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group" aria-label="Skill Swap Home">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white flex items-center justify-center shadow-lg">
                <Repeat size={22} className="text-gold-300" />
              </div>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {needsProfileRecovery ? 'Complete Your Student Profile' : 'Verify Your College Email'}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {COLLEGE_NAME} Account Security
            </p>
          </div>

          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-2xl p-7 sm:p-8 space-y-5">
            {activeError && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2.5"
              >
                <AlertCircle size={17} className="shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{activeError}</span>
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs flex items-start gap-2.5"
              >
                <CheckCircle2 size={17} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Case 1: Verified via action link while signed out */}
            {codeVerifiedSignedOut && !currentUser && (
              <div className="text-center space-y-4">
                <Link
                  to="/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white hover:bg-brand-500 transition"
                >
                  Continue to Sign In
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}

            {/* Case 2: Signed in, email NOT verified yet */}
            {needsEmailVerification && (
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200/70 dark:border-brand-800/50">
                  <MailCheck size={22} className="shrink-0 text-brand-600 dark:text-brand-400 mt-0.5" />
                  <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <p className="font-bold text-slate-900 dark:text-white mb-1">
                      Verification link sent to {currentUser?.email}
                    </p>
                    <p>
                      Click the link in your Mount Carmel College inbox to verify your email address. Your student profile will be initialized automatically once verified.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="lg"
                  variant="primary"
                  className="w-full justify-center"
                  loading={busy}
                  onClick={handleCheckVerification}
                >
                  <RefreshCw size={16} />
                  I&apos;ve Verified My Email
                </Button>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1 justify-center"
                    disabled={busy || resendCooldown > 0}
                    onClick={handleResend}
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Verification Email'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="justify-center text-rose-600 dark:text-rose-400"
                    onClick={handleSignOut}
                  >
                    <LogOut size={15} />
                    Sign Out
                  </Button>
                </div>
              </div>
            )}

            {/* Case 3: Signed in & verified, but Firestore profile incomplete (Recovery) */}
            {needsProfileRecovery && (
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50">
                  <ShieldCheck size={22} className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <p className="font-bold text-slate-900 dark:text-white mb-1">
                      Account Recovery ({currentUser?.email})
                    </p>
                    <p>
                      Your email is verified, but your student profile has not been initialized yet. Confirm your details below to finish setting up your account.
                    </p>
                  </div>
                </div>

                <Input
                  label="Full Name"
                  id="recovery-fullName"
                  value={recoveryName}
                  onChange={(e) => setRecoveryName(e.target.value)}
                  placeholder="Your full name"
                  required
                />

                <div>
                  <label htmlFor="recovery-course" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    Course
                  </label>
                  <select
                    id="recovery-course"
                    value={recoveryCourse}
                    onChange={(e) => setRecoveryCourse(e.target.value)}
                    className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 py-2.5 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {MCC_COURSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="recovery-year" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    Year / Semester
                  </label>
                  <select
                    id="recovery-year"
                    value={recoveryYear}
                    onChange={(e) => setRecoveryYear(e.target.value)}
                    className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 py-2.5 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="1st Year (Sem 1-2)">1st Year (Sem 1-2)</option>
                    <option value="2nd Year (Sem 3-4)">2nd Year (Sem 3-4)</option>
                    <option value="3rd Year (Sem 5-6)">3rd Year (Sem 5-6)</option>
                    <option value="Postgraduate (PG Sem 1-4)">Postgraduate (PG Sem 1-4)</option>
                  </select>
                </div>

                <Button
                  type="button"
                  size="lg"
                  variant="primary"
                  className="w-full justify-center"
                  loading={busy}
                  onClick={handleCheckVerification}
                >
                  Complete Profile Setup
                  <ArrowRight size={16} />
                </Button>
              </div>
            )}

            {/* Case 4: Visited /verify-email directly while signed out without an action code */}
            {!currentUser && !oobCode && !codeVerifiedSignedOut && (
              <div className="text-center space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Please sign in or register with your Mount Carmel College email to verify your account.
                </p>
                <div className="flex gap-3 justify-center">
                  <Link to="/login" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-500">
                    Sign In
                  </Link>
                  <Link to="/register" className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200">
                    Register
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};

export default VerifyEmailPage;
