import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Repeat, 
  Menu, 
  X, 
  Compass, 
  LayoutDashboard, 
  ArrowLeftRight, 
  User, 
  LogIn, 
  UserPlus, 
  LogOut, 
  GraduationCap,
  Sun,
  Moon,
  ShieldAlert,
  Loader2
} from 'lucide-react';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { APP_NAME, COLLEGE_NAME } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getReceivedSwapRequests } from '../services/firestoreService';

const Navbar = ({ isAuthenticatedLayout = false, minimal = false }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, userProfile, logout, isAuthenticated, isStudentReady, isAdmin, adminSession } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const [inboundCount, setInboundCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const fetchPendingCount = async () => {
      if (!currentUser?.uid || !isStudentReady) {
        setInboundCount(0);
        return;
      }
      try {
        const received = await getReceivedSwapRequests(currentUser.uid);
        if (isMounted) {
          const count = received.filter((r) => r.status === 'pending').length;
          setInboundCount(count);
        }
      } catch (err) {
        // Silent fallback for navbar badge
      }
    };

    fetchPendingCount();
    return () => {
      isMounted = false;
    };
  }, [currentUser?.uid, isStudentReady, location.pathname]);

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

  const navLinks = (isAuthenticatedLayout || isAuthenticated) ? [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Discover', path: '/discover', icon: Compass },
    { name: 'Requests', path: '/requests', icon: ArrowLeftRight, badge: inboundCount },
    { name: 'Profile', path: '/profile', icon: User },
  ] : [
    { name: 'Discover Skills', path: '/discover', icon: Compass },
  ];

  const isCurrentActive = (path) => location.pathname === path;

  // Compute student display info from authenticated user session
  const displayName = adminSession
    ? 'MCC Administrator'
    : ((userProfile?.fullName && userProfile.fullName !== 'Carmel Student')
      ? userProfile.fullName
      : (currentUser?.displayName && currentUser.displayName !== 'Carmel Student'
        ? currentUser.displayName
        : (userProfile?.fullName || 'Carmel Student')));

  const initials = adminSession
    ? 'AD'
    : (displayName
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'CS');

  const courseSnippet = adminSession
    ? 'Admin / Faculty'
    : (userProfile?.course ? userProfile.course.split(' ')[0] : 'MCC Student');

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/10 transition-colors duration-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Campus Tag */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5 group" aria-label="Skill Swap Home">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white flex items-center justify-center shadow-md shadow-brand-900/30 ring-1 ring-gold-500/30 group-hover:scale-105 transition-transform">
                <Repeat size={19} className="group-hover:rotate-180 transition-transform duration-500 text-amber-200" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-slate-900 dark:text-white text-lg tracking-tight group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                  {APP_NAME}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
              </div>
            </Link>
            <div className="hidden sm:block">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-carmel-50 dark:bg-carmel-950/70 text-carmel-700 dark:text-carmel-300 border border-carmel-200/80 dark:border-carmel-800/80 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
                Mount Carmel College
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          {!minimal && (
          <nav className="hidden md:flex items-center gap-1.5 bg-slate-100/70 dark:bg-slate-900/90 p-1 rounded-2xl border border-slate-200/70 dark:border-white/10 backdrop-blur-md">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isCurrentActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-900/40'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-white' : 'text-slate-400 dark:text-slate-500'} />
                  <span>{item.name}</span>
                  {item.badge > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-carmel-500 text-white leading-none shadow-xs animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          )}

          {/* Desktop Right Action Area: Theme Toggle + Profile / Auth */}
          <div className="hidden md:flex items-center gap-2.5">
            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all focus:outline-none cursor-pointer"
            >
              {isDark ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
            </button>

            {minimal ? (
              currentUser ? (
                <Button variant="ghost" size="sm" onClick={handleLogout} disabled={isLoggingOut}>
                  {isLoggingOut ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
                  Sign Out
                </Button>
              ) : null
            ) : (
            <>
            {/* Admin Portal Access Button */}
            <Link
              to={isAdmin ? "/admin" : "/admin/login"}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 hover:text-carmel-700 dark:hover:text-carmel-300 hover:border-carmel-300/60 transition-colors flex items-center gap-1.5"
              title={isAdmin ? "Open Admin Control Center" : "Administrative Login Portal"}
            >
              <ShieldAlert size={14} className="text-carmel-600 dark:text-carmel-400" />
              <span>Admin</span>
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 pl-1 border-l border-slate-200 dark:border-slate-800">
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                >
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white font-bold flex items-center justify-center text-xs shadow-xs ring-2 ring-gold-500/40">
                    {initials}
                  </div>
                  <div className="text-left text-xs">
                    <span className="font-bold text-slate-900 dark:text-slate-100 block leading-tight max-w-[130px] truncate">
                      {displayName}
                    </span>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                      {courseSnippet}
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  title="Sign Out of Skill Swap"
                  className="p-2 rounded-xl text-slate-400 hover:text-carmel-400 dark:hover:text-carmel-400 hover:bg-carmel-50 dark:hover:bg-carmel-950/40 transition-colors focus:outline-none cursor-pointer disabled:opacity-50"
                  aria-label="Sign Out"
                >
                  {isLoggingOut ? (
                    <Loader2 size={16} className="animate-spin text-carmel-500" />
                  ) : (
                    <LogOut size={16} />
                  )}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    <LogIn size={15} />
                    Log In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    <UserPlus size={15} />
                    Get Started
                  </Button>
                </Link>
              </div>
            )}
            </>
            )}
          </div>

          {/* Mobile Actions: Theme Toggle + Menu Button */}
          <div className="flex items-center gap-1 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none cursor-pointer"
            >
              {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
            </button>
            {minimal ? (
              currentUser ? (
                <Button variant="ghost" size="sm" onClick={handleLogout} disabled={isLoggingOut}>
                  {isLoggingOut ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
                  Sign Out
                </Button>
              ) : null
            ) : (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            )}
          </div>

        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {!minimal && mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-2 pb-5 space-y-2 shadow-lg animate-fadeIn">
          <div className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isCurrentActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active
                      ? 'bg-brand-600 text-white font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon size={18} className={active ? 'text-white' : 'text-slate-400 dark:text-slate-500'} />
                    <span>{item.name}</span>
                  </div>
                  {item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-carmel-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            {isAuthenticated ? (
              <div className="space-y-2">
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <div className="w-9 h-9 rounded-full bg-brand-600 text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                    {initials}
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block">{displayName}</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{currentUser?.email}</span>
                  </div>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  loading={isLoggingOut}
                  disabled={isLoggingOut}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full justify-center text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/50"
                >
                  <LogOut size={15} />
                  Sign Out
                </Button>
              </div>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full justify-center">
                    <LogIn size={15} />
                    Log In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="sm" className="w-full justify-center">
                    <UserPlus size={15} />
                    Get Started Free
                  </Button>
                </Link>
              </>
            )}

            {/* Mobile Admin Link */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <Link
                to={isAdmin ? "/admin" : "/admin/login"}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-xs font-semibold text-rose-700 dark:text-rose-300"
              >
                <div className="flex items-center gap-2">
                  <ShieldAlert size={15} className="text-rose-600 dark:text-rose-400" />
                  <span>College Administrator Console</span>
                </div>
                <span className="text-[10px] font-mono bg-rose-200/80 dark:bg-rose-900/80 px-1.5 py-0.5 rounded">
                  Portal
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
