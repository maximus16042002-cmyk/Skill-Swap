import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import AuthLayout, { AuthSlip } from '../components/auth/AuthLayout';
import { Alert } from '../components/ui/primitives';
import { buttonClass } from '../components/common/buttonStyles';
import { useAuth } from '../context/AuthContext';
import { mapFirebaseAuthError } from '../services/authService';
import { COURSES } from '../utils/constants';
import { ACADEMIC_YEARS } from '../utils/profile';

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
  const linkCheck = useRef(null);

  // Used only when a verified user has no cached details and no Firestore profile
  const [recoveryName, setRecoveryName] = useState(null);
  const [recoveryCourse, setRecoveryCourse] = useState('');
  const [recoveryYear, setRecoveryYear] = useState('');
  const fullName = recoveryName ?? currentUser?.displayName ?? '';

  // Go home once verified and the Firestore profile is confirmed ready
  useEffect(() => {
    if (isStudentReady) navigate('/dashboard', { replace: true });
  }, [isStudentReady, navigate]);

  // Cooldown timer for the resend button
  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Handle the link in the email (?mode=verifyEmail&oobCode=...)
  useEffect(() => {
    if (!oobCode || (mode && mode !== 'verifyEmail')) return undefined;
    // A link works once, so ask once even when this effect runs again.
    if (linkCheck.current?.code !== oobCode) linkCheck.current = { code: oobCode, result: applyVerificationCode(oobCode) };
    let cancelled = false;

    const handleCode = async () => {
      setBusy(true);
      setErrorMessage('');
      setStatusMessage('Checking your email link…');
      try {
        const result = await linkCheck.current.result;
        if (cancelled) return;
        if (result.signedIn && result.profile) {
          setStatusMessage('Your email is verified. Opening your home page…');
          navigate('/dashboard', { replace: true });
        } else {
          setCodeVerifiedSignedOut(true);
          setStatusMessage('');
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

  const handleCheckVerification = async (e) => {
    e?.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      // The form counts only while it is showing. Otherwise their choices from sign-up are used.
      const result = await checkVerificationAndCompleteProfile(needsProfileRecovery
        ? { fullName: fullName.trim(), course: recoveryCourse, year: recoveryYear }
        : {});
      if (result.profile) {
        setStatusMessage('Your email is verified. Opening your home page…');
        navigate('/dashboard', { replace: true });
      } else if (!result.verified) {
        setErrorMessage('Your email isn’t verified yet. Open the link we sent you, then try again.');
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
      setStatusMessage('Sent. It can take a minute, and it may land in your spam folder.');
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

  const verified = codeVerifiedSignedOut && !currentUser;
  const activeError = errorMessage || profileError;
  const name = fullName.trim().split(/\s+/)[0];

  const { title, intro } = verified
    ? { title: 'Your email is verified', intro: 'Sign in to open your home page.' }
    : needsProfileRecovery
      ? { title: 'Finish your profile', intro: 'Your email is verified. We just need these details again to set up your account.' }
      : needsEmailVerification
        ? { title: 'Verify your college email', intro: <>We sent a link to <strong className="font-semibold text-ink [overflow-wrap:anywhere]">{currentUser?.email}</strong>. Open it, then come back here.</> }
        : { title: 'Verify your college email', intro: oobCode ? '' : 'Sign in, or register with your college email first.' };

  return (
    <AuthLayout
      title={title}
      intro={intro}
      aside={(
        <AuthSlip
          title={name ? `${name}’s swap slip` : 'Your swap slip'}
          get="What you want to learn"
          give="What you can teach"
          note="This comes next: one skill on each side, and you see who fits both ways."
        />
      )}
    >
      {activeError && <Alert tone="bad" className="mb-5">{activeError}</Alert>}
      {statusMessage && <Alert className="mb-5">{statusMessage}</Alert>}

      {/* 1. Verified through the email link while signed out */}
      {verified && <Link to="/login" className={buttonClass({ size: 'lg' })}>Sign in</Link>}

      {/* 2. Signed in, email not verified yet */}
      {needsEmailVerification && (
        <>
          <Button size="lg" className="w-full" loading={busy} onClick={handleCheckVerification}>I’ve verified my email</Button>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" className="flex-1" disabled={busy || resendCooldown > 0} onClick={handleResend}>
              {resendCooldown > 0 ? `Send again in ${resendCooldown}s` : 'Send it again'}
            </Button>
            <Button variant="outline" className="flex-1" onClick={handleSignOut}>Use another email</Button>
          </div>
        </>
      )}

      {/* 3. Verified, but the Firestore profile was never created */}
      {needsProfileRecovery && (
        <form onSubmit={handleCheckVerification} className="space-y-5">
          <Input label="Full name" id="recovery-fullName" autoComplete="name" value={fullName} onChange={(e) => setRecoveryName(e.target.value)} required />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label="Course" id="recovery-course" value={recoveryCourse} onChange={(e) => setRecoveryCourse(e.target.value)} options={[['', 'Choose your course'], ...COURSES]} required />
            <Select label="Year" id="recovery-year" value={recoveryYear} onChange={(e) => setRecoveryYear(e.target.value)} options={[['', 'Choose your year'], ...ACADEMIC_YEARS]} required />
          </div>
          <Button type="submit" size="lg" className="w-full" loading={busy}>Save and continue</Button>
        </form>
      )}

      {/* 4. Opened /verify-email directly, or with a link that failed, while signed out */}
      {!currentUser && !verified && !(oobCode && busy) && (
        <div className="flex flex-wrap gap-2">
          <Link to="/login" className={buttonClass({ size: 'lg' })}>Sign in</Link>
          <Link to="/register" className={buttonClass({ size: 'lg', variant: 'outline' })}>Register</Link>
        </div>
      )}
    </AuthLayout>
  );
};

export default VerifyEmailPage;
