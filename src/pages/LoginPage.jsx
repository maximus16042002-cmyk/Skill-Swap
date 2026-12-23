import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Button from '../components/common/Button';
import Checkbox from '../components/common/Checkbox';
import Input from '../components/common/Input';
import Modal from '../components/ui/Modal';
import AuthLayout, { AuthSlip } from '../components/auth/AuthLayout';
import DemoModePanel from '../components/auth/DemoModePanel';
import { Alert } from '../components/ui/primitives';
import { EMAIL_PLACEHOLDER, DEMO_EMAIL_DOMAIN, ADMIN_CONFIG } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { mapFirebaseAuthError } from '../services/authService';
import { usingEmulators, isDemoAuthEnabled } from '../services/firebase';
import { DEMO_PASSWORD, DEMO_ADMIN } from '../utils/demoAccounts';

/** Asks for an email and sends a reset link to it. */
const ForgotPassword = ({ open, onClose, startWith }) => {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEmail(startWith);
    setError('');
    setSent(false);
    // Only when it opens, so typing in the page behind can't reset it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim().includes('@')) {
      setError('Enter the email you signed up with');
      return;
    }
    setError('');
    setSending(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      console.error('Password reset error:', err);
      // Never say whether an account exists.
      if (err.code === 'auth/user-not-found') setSent(true);
      else setError(mapFirebaseAuthError(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reset account password"
      footer={sent ? <Button onClick={onClose}>Done</Button> : (
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="forgot-form" loading={sending}>Send reset link</Button>
        </>
      )}
    >
      {sent ? (
        <p role="status" className="text-lg">
          If there’s an account for <strong className="[overflow-wrap:anywhere]">{email}</strong>, a link to set a new password is on its way. Check your spam folder too.
        </p>
      ) : (
        <form id="forgot-form" onSubmit={submit} noValidate>
          <Input
            label="College email"
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder={EMAIL_PLACEHOLDER}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            helperText="We’ll send a link to set a new password."
          />
        </form>
      )}
    </Modal>
  );
};

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [quickEmail, setQuickEmail] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const { login, loginAsAdmin } = useAuth();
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
    setError('');
    const cleanEmail = String(rawEmail || '').trim().toLowerCase();

    if (!cleanEmail) {
      setError('Enter your college email.');
      return;
    }
    if (!rawPassword) {
      setError('Enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      if (cleanEmail.startsWith('admin@')) {
        await loginAsAdmin(cleanEmail, rawPassword);
        navigate('/admin', { replace: true, state: null });
      } else {
        const cred = await login(cleanEmail, rawPassword, { remember });
        if (cred?.user && !cred.user.emailVerified) {
          navigate('/verify-email', { replace: true, state: null });
        } else {
          navigate(fromLocation, { replace: true, state: null });
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(cleanEmail.startsWith('admin@') ? (err.message || 'Wrong admin password.') : mapFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
      setQuickEmail('');
    }
  };

  const quickLogin = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setQuickEmail(demoEmail);
    performLogin(demoEmail, demoPassword);
  };

  const fillIn = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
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

  return (
    <AuthLayout
      title="Sign in to Skill Swap"
      tab="Sign in"
      aside={usingEmulators ? <DemoModePanel onSignIn={quickLogin} busyEmail={quickEmail} /> : <AuthSlip filled get="You teach me." give="I teach you." />}
    >
      {error && <Alert tone="bad" className="mb-5">{error}</Alert>}

      <form onSubmit={(e) => { e.preventDefault(); performLogin(email, password); }} noValidate className="space-y-5">
        <Input
          label="College email"
          id="login-email"
          type="email"
          autoComplete="username"
          placeholder={EMAIL_PLACEHOLDER}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          id="login-password"
          type="password"
          autoComplete="current-password"
          showPasswordToggle
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-6">
          <Checkbox id="login-remember" label="Keep me signed in" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <button type="button" onClick={() => setForgotOpen(true)} className="text-link min-h-11">Forgot password?</button>
        </div>

        {!usingEmulators && isDemoAuthEnabled && (
          <p className="flex flex-wrap items-center gap-x-4 text-base text-muted">
            Fill in a demo account:
            <button type="button" onClick={() => fillIn(`ananya.sharma${DEMO_EMAIL_DOMAIN}`, 'Student123!')} className="text-link min-h-11">Student</button>
            <button type="button" onClick={() => fillIn(ADMIN_CONFIG.email, 'admin123')} className="text-link min-h-11">Admin</button>
          </p>
        )}

        <Button type="submit" size="lg" loading={isLoading} className="w-full">Sign in</Button>
      </form>

      <p className="mt-6 text-lg">
        New to Skill Swap? <Link to="/register" className="text-link inline-block py-2">Register as a student</Link>
      </p>
      <Link to="/admin/login" className="mt-1 inline-block py-2.5 text-base text-muted underline decoration-edge underline-offset-4 hover:text-ink">Admin login</Link>

      <ForgotPassword open={forgotOpen} onClose={() => setForgotOpen(false)} startWith={email} />
    </AuthLayout>
  );
};

export default LoginPage;
