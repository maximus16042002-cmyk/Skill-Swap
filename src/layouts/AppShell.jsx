import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Repeat, Search, Bell, Sun, Moon, LogOut, UserRound, Eye, Menu as MenuIcon, X,
  CheckCheck, ChevronRight, Settings2, WifiOff, ShieldCheck,
} from 'lucide-react';
import { NAV_SECTIONS, ADMIN_NAV_ITEM, MOBILE_TABS } from './navigation';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Menu, { MenuItem, MenuDivider } from '../components/ui/Menu';
import { Kbd, ProgressBar } from '../components/ui/primitives';
import CommandPalette from '../components/shell/CommandPalette';
import NotificationItem from '../components/shell/NotificationItem';
import { markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import { shortCourse } from '../utils/format';
import { APP_NAME, COLLEGE_NAME } from '../utils/constants';
import { usingEmulators } from '../services/firebase';
import { DEMO_ACCOUNTS, DEMO_ADMIN } from '../utils/demoAccounts';
import SessionReminder from '../components/shell/SessionReminder';

const Logo = ({ compact = false }) => (
  <Link to="/dashboard" className="group flex items-center gap-2.5">
    <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white shadow-sm ring-1 ring-gold-500/30 transition-transform group-hover:scale-105">
      <Repeat size={18} className="text-amber-200 transition-transform duration-500 group-hover:rotate-180" />
    </span>
    {!compact && (
      <span className="leading-tight">
        <span className="block text-base font-black tracking-tight text-slate-900 dark:text-white">{APP_NAME}</span>
        <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-carmel-600 dark:text-carmel-400">{COLLEGE_NAME}</span>
      </span>
    )}
  </Link>
);

const CountBadge = ({ count, className = '' }) =>
  count > 0 ? (
    <span className={`min-w-[1.25rem] rounded-full bg-carmel-600 px-1.5 py-0.5 text-center text-[10px] font-black leading-none text-white shadow-sm ${className}`}>
      {count > 99 ? '99+' : count}
    </span>
  ) : null;

const SidebarNav = ({ onNavigate }) => {
  const { badgeCounts } = useAppData();
  const { isAdmin } = useAuth();
  const sections = isAdmin
    ? [...NAV_SECTIONS, { title: 'Admin', items: [ADMIN_NAV_ITEM] }]
    : NAV_SECTIONS;
  return (
    <nav className="space-y-6" aria-label="Main navigation">
      {sections.map((section) => (
        <div key={section.title}>
          <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">{section.title}</p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              const count = item.badge ? badgeCounts[item.badge] : 0;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${isActive
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-white'}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="sidebar-active"
                            className="absolute inset-0 rounded-xl border border-brand-200 bg-gradient-to-r from-brand-50 to-white shadow-sm dark:border-white/10 dark:from-brand-500/15 dark:to-brand-500/5"
                            transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                          />
                        )}
                        <Icon size={18} className={`relative ${isActive ? 'text-brand-600 dark:text-brand-300' : ''}`} />
                        <span className="relative flex-1">{item.name}</span>
                        <CountBadge count={count} className="relative" />
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
};

const LevelCard = () => {
  const { levelInfo, xp } = useAppData();
  return (
    <Link to="/achievements" className="group relative block overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-3.5 transition hover:border-amber-300 dark:border-white/[0.08] dark:from-white/[0.05] dark:to-white/[0.01] dark:hover:border-amber-400/40">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-400/20 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">Level {levelInfo.level}</span>
        <span className="text-xs font-black tabular-nums text-slate-700 dark:text-slate-200">{xp.total} XP</span>
      </div>
      <p className="relative mt-0.5 text-sm font-black text-slate-900 dark:text-white">{levelInfo.name}</p>
      <ProgressBar value={levelInfo.progress} tone="gold" className="relative mt-2.5" />
      <p className="relative mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        {levelInfo.next ? `${levelInfo.next.min - xp.total} XP to ${levelInfo.next.name}` : 'Max level reached'}
      </p>
    </Link>
  );
};

const NotificationBell = () => {
  const navigate = useNavigate();
  const { notifications, badgeCounts } = useAppData();
  const recent = notifications.slice(0, 7);
  return (
    <Menu
      width="w-[22rem]"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className={`relative rounded-xl p-2.5 transition-colors ${open ? 'bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white'}`}
          aria-label={`Notifications${badgeCounts.notifications ? ` (${badgeCounts.notifications} unread)` : ''}`}
        >
          <Bell size={19} className={badgeCounts.notifications ? 'animate-wiggle' : ''} />
          {badgeCounts.notifications > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-carmel-500" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-carmel-500 ring-2 ring-white dark:ring-slate-950" />
            </span>
          )}
        </button>
      )}
    >
      <div className="flex items-center justify-between px-2.5 pb-2 pt-1.5">
        <p className="text-sm font-black text-slate-900 dark:text-white">Notifications</p>
        {badgeCounts.notifications > 0 && (
          <button type="button" onClick={(e) => { e.stopPropagation(); markAllNotificationsRead(notifications); }} className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>
      <div className="max-h-96 space-y-0.5 overflow-y-auto">
        {recent.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">You're all caught up ✨</p>
        ) : (
          recent.map((n) => (
            <NotificationItem
              key={n.id}
              notification={n}
              compact
              onClick={() => {
                if (!n.read) markNotificationRead(n.id);
                navigate(n.link || '/notifications');
              }}
            />
          ))
        )}
      </div>
      <Link to="/notifications" className="mt-1 flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]">
        View all activity <ChevronRight size={14} />
      </Link>
    </Menu>
  );
};

const UserMenu = ({ onSignOut, onSwitch }) => {
  const { userProfile, currentUser } = useAuth();
  const { levelInfo } = useAppData();
  const navigate = useNavigate();
  const name = userProfile?.fullName || currentUser?.displayName || 'Carmel Student';
  return (
    <Menu
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06]">
          <Avatar name={name} uid={currentUser?.uid} avatarId={userProfile?.avatar} size="sm" online />
          <span className="hidden text-left leading-tight xl:block">
            <span className="block max-w-[9rem] truncate text-xs font-bold text-slate-900 dark:text-white">{name}</span>
            <span className="block text-[10px] font-semibold text-slate-500">Lv {levelInfo.level} · {shortCourse(userProfile?.course)}</span>
          </span>
          <span className="sr-only xl:hidden">Account menu</span>
        </button>
      )}
    >
      <div className="px-3 pb-2 pt-1.5">
        <p className="truncate text-sm font-black text-slate-900 dark:text-white">{name}</p>
        <p className="truncate text-xs text-slate-500">{currentUser?.email}</p>
      </div>
      <MenuDivider />
      <MenuItem icon={Eye} onClick={() => navigate(`/student/${currentUser?.uid}`)}>View public profile</MenuItem>
      <MenuItem icon={UserRound} onClick={() => navigate('/profile')}>Edit profile</MenuItem>
      <MenuItem icon={Settings2} onClick={() => navigate('/profile?tab=preferences')}>Preferences</MenuItem>
      {usingEmulators && (
        <>
          <MenuDivider />
          <p className="px-3 pb-1 pt-1.5 text-[10px] font-black uppercase tracking-widest text-violet-500">Switch demo account</p>
          {DEMO_ACCOUNTS.filter((a) => a.email !== currentUser?.email).map((a) => (
            <MenuItem key={a.email} icon={Repeat} onClick={() => onSwitch(a.email)}>{a.name}</MenuItem>
          ))}
          <MenuItem icon={ShieldCheck} onClick={() => onSwitch(DEMO_ADMIN.email)}>Administrator</MenuItem>
        </>
      )}
      <MenuDivider />
      <MenuItem icon={LogOut} onClick={onSignOut} danger>Sign out</MenuItem>
    </Menu>
  );
};

const OfflineBanner = () => {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-1.5 text-xs font-bold text-amber-950">
      <WifiOff size={14} /> You're offline — showing cached data. Changes will sync when you reconnect.
    </div>
  );
};

const AppShell = () => {
  const { logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { badgeCounts } = useAppData();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const handleSignOut = useCallback(async () => {
    await logout();
    toast.info('Signed out', { description: 'See you around campus!' });
    navigate('/login', { replace: true, state: { fromLogout: true } });
  }, [logout, navigate, toast]);

  // Demo mode: sign out, then let the login page sign straight in as the chosen account.
  const handleSwitch = useCallback(async (email) => {
    await logout();
    navigate('/login', { replace: true, state: { fromLogout: true, switchTo: email } });
  }, [logout, navigate]);

  const isMessages = location.pathname.startsWith('/messages');

  return (
    <div className="app-aurora min-h-screen bg-slate-100 text-slate-900 dark:bg-ink-950 dark:text-slate-100">
      <OfflineBanner />
      {usingEmulators && (
        <div className="bg-violet-600 px-4 py-1 text-center text-[11px] font-bold text-white">
          Demo mode: saved on this computer only, not in your Firebase project · use start-live.bat for the real site
        </div>
      )}
      <SessionReminder />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white/80 px-4 py-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-950/70 lg:flex">
        <div className="px-2"><Logo /></div>
        <div className="mt-8 flex-1 overflow-y-auto no-scrollbar">
          <SidebarNav />
        </div>
        {location.pathname !== '/achievements' && <div className="mt-4"><LevelCard /></div>}
      </aside>

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-950/70">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button type="button" onClick={() => setDrawerOpen(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06] lg:hidden" aria-label="Open menu">
              <MenuIcon size={20} />
            </button>
            <div className="lg:hidden"><Logo compact /></div>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="ml-auto flex h-10 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-400 transition-colors hover:border-slate-300 hover:text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/15 dark:hover:text-slate-300 sm:w-72 lg:ml-0 lg:w-96"
            >
              <Search size={16} />
              <span className="sr-only sm:hidden">Search students, skills, pages</span>
              <span className="hidden flex-1 text-left sm:block">Search students, skills, pages…</span>
              <span className="hidden items-center gap-1 sm:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
            </button>

            <div className="flex items-center gap-1 lg:ml-auto">
              <button type="button" onClick={toggleTheme} className="rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={isDark ? 'sun' : 'moon'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }} className="block">
                    {isDark ? <Sun size={19} /> : <Moon size={19} />}
                  </motion.span>
                </AnimatePresence>
              </button>
              <NotificationBell />
              <UserMenu onSignOut={handleSignOut} onSwitch={handleSwitch} />
            </div>
          </div>
        </header>

        <main className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${isMessages ? 'pb-20 pt-4 lg:pb-6' : 'pb-28 pt-6 sm:pt-8 lg:pb-12'}`}>
          <motion.div key={location.pathname.split('/')[1]} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile bottom tabs */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-950/90 lg:hidden" aria-label="Mobile navigation">
        <div className="grid grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const count = tab.badge ? badgeCounts[tab.badge] : 0;
            return (
              <NavLink key={tab.path} to={tab.path} className={({ isActive }) => `relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold ${isActive ? 'text-brand-600 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400'}`}>
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="mobile-tab" className="absolute top-0 h-0.5 w-10 rounded-full bg-gradient-to-r from-brand-500 to-carmel-500" />}
                    <span className="relative">
                      <Icon size={20} />
                      {count > 0 && <CountBadge count={count} className="absolute -right-3 -top-1.5" />}
                    </span>
                    {tab.name}
                  </>
                )}
              </NavLink>
            );
          })}
          <button type="button" onClick={() => setDrawerOpen(true)} className="flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span className="relative">
              <MenuIcon size={20} />
              {(badgeCounts.requests + badgeCounts.notifications) > 0 && <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-carmel-500" />}
            </span>
            More
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawerOpen(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 40 }}
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white px-4 py-5 shadow-2xl dark:bg-slate-950"
            >
              <div className="flex items-center justify-between px-2">
                <Logo />
                <button type="button" onClick={() => setDrawerOpen(false)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close menu"><X size={18} /></button>
              </div>
              <div className="mt-8 flex-1 overflow-y-auto"><SidebarNav onNavigate={() => setDrawerOpen(false)} /></div>
              <div className="mt-4 space-y-2">
                <LevelCard />
                <button type="button" onClick={handleSignOut} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-rose-600 dark:border-white/10 dark:text-rose-400">
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onSignOut={handleSignOut} />
    </div>
  );
};

export default AppShell;
