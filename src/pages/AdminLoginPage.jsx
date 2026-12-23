import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import AuthLayout from '../components/auth/AuthLayout';
import { Alert } from '../components/ui/primitives';
import { ADMIN_CONFIG } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { isDemoAuthEnabled, usingEmulators } from '../services/firebase';

// Emulator mode signs in as the seeded allow-listed admin (live data).
const DEMO_ADMIN_PASSWORD = usingEmulators ? 'admin12345' : 'admin123';

const AdminLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { loginAsAdmin, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const signIn = async (address, secret, next) => {
    setError('');
    if (!address.trim() || !secret) {
      setError(address.trim() ? 'Enter the admin password.' : 'Enter the admin email.');
      return;
    }
    setIsLoading(true);
    try {
      await loginAsAdmin(address.trim(), secret);
      navigate(next, { replace: true });
    } catch (err) {
      console.error('Admin login error:', err);
      setError(err.message || 'Couldn’t sign you in.');
    } finally {
      setIsLoading(false);
    }
  };

  // Already signed in as an admin: nothing to do here.
  if (isAdmin && !isLoading) return <Navigate to={location.state?.from?.pathname || '/admin'} replace />;

  return (
    <AuthLayout
      title="Admin console"
      intro={<>For looking after Skill Swap. Students <Link to="/login" className="text-link inline-block py-2">sign in here</Link>.</>}
    >
      {error && <Alert tone="bad" className="mb-5">{error}</Alert>}

      <form
        noValidate
        onSubmit={(e) => { e.preventDefault(); signIn(email, password, location.state?.from?.pathname || '/admin'); }}
        className="space-y-5"
      >
        <Input label="Admin email" id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" id="admin-password" type="password" autoComplete="current-password" showPasswordToggle value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" size="lg" loading={isLoading} className="w-full">Sign in as admin</Button>
      </form>

      {/* Demo and emulator only */}
      {isDemoAuthEnabled && (
        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-6">
          <Button variant="outline" disabled={isLoading} onClick={() => signIn(ADMIN_CONFIG.email, DEMO_ADMIN_PASSWORD, '/admin')}>Open with the demo admin</Button>
          <Button variant="ghost" onClick={() => { setEmail(ADMIN_CONFIG.email); setPassword(DEMO_ADMIN_PASSWORD); setError(''); }}>Fill in demo details</Button>
        </div>
      )}
    </AuthLayout>
  );
};

export default AdminLoginPage;
