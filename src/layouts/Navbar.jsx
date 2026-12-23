import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import { buttonClass } from '../components/common/buttonStyles';
import Logo from '../components/ui/Logo';
import ThemeToggle from '../components/shell/ThemeToggle';
import { useAuth } from '../context/AuthContext';

/**
 * Header for the pages you can see without signing in. `minimal` is for the
 * sign-in and sign-up screens, which only need the logo and a way out.
 */
const Navbar = ({ minimal = false }) => {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout, isAuthenticated, isAdmin } = useAuth();

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoggingOut(false);
      navigate('/login', { replace: true, state: { fromLogout: true } });
    }
  };

  const signOut = (
    <Button variant="ghost" onClick={handleLogout} loading={isLoggingOut} className="px-3">Sign out</Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page">
      <div className="wrap flex h-16 items-center">
        <Link to="/" aria-label="Skill Swap home" className="flex h-11 items-center"><Logo /></Link>
        <nav className="ml-auto flex items-center gap-0.5 sm:gap-1.5" aria-label="Main navigation">
          {!minimal && location.pathname === '/' && (
            <a href="#how-it-works" className={buttonClass({ variant: 'ghost', className: 'hidden px-3 sm:inline-flex' })}>How it works</a>
          )}
          <ThemeToggle />
          {minimal && currentUser && signOut}
          {!minimal && isAuthenticated && (
            <>
              <span className="hidden sm:block">{signOut}</span>
              <Link to={isAdmin ? '/admin' : '/dashboard'} className={buttonClass()}>
                {isAdmin ? 'Admin console' : 'Go to your home'}
              </Link>
            </>
          )}
          {!minimal && !isAuthenticated && (
            <>
              <Link to="/login" className={buttonClass({ variant: 'ghost', className: 'px-3' })}>Log in</Link>
              <Link to="/register" className={buttonClass()}>Join free</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
