import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Bell, LogOut, Eye, Settings2, Repeat, ShieldCheck } from 'lucide-react';
import { MAIN_NAV, ACCOUNT_NAV, ADMIN_NAV_ITEM } from './navigation';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Logo from '../components/ui/Logo';
import Menu, { MenuItem, MenuDivider } from '../components/ui/Menu';
import { Kbd } from '../components/ui/primitives';
import CommandPalette from '../components/shell/CommandPalette';
import NotificationItem from '../components/shell/NotificationItem';
import SessionReminder from '../components/shell/SessionReminder';
import ThemeToggle from '../components/shell/ThemeToggle';
import { markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import { hasOfflineCopy, usingEmulators } from '../services/firebase';
import { DEMO_ACCOUNTS, DEMO_ADMIN } from '../utils/demoAccounts';
import { getInitials } from '../utils/format';

const shown = (count) => (count > 99 ? '99+' : count);

const TopNav = () => {
  const { badgeCounts } = useAppData();
  return (
    <nav className="hidden h-full lg:block" aria-label="Main navigation">
      <ul className="flex h-full">
        {MAIN_NAV.map((item) => {
          const count = badgeCounts[item.badge] || 0;
          return (
            <li key={item.path} className="h-full">
              <NavLink
                to={item.path}
                className={({ isActive }) => `relative flex h-full items-center gap-1.5 px-3 text-base font-semibold -outline-offset-4 transition-colors xl:px-3.5 ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`}
              >
                {({ isActive }) => (
                  <>
                    {item.name}
                    {count > 0 && (
                      <span className="min-w-[1.375rem] rounded-full bg-ink px-1.5 text-center text-sm font-semibold leading-[1.375rem] text-page">
                        {shown(count)}<span className="sr-only"> waiting</span>
                      </span>
                    )}
                    {isActive && (
                      <motion.span
                        layoutId="top-nav"
                        className="absolute inset-x-3 bottom-0 h-[3px] bg-ink xl:inset-x-3.5"
                        transition={{ type: 'spring', stiffness: 520, damping: 42 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

const PhoneTabs = ({ inChat }) => {
  const { badgeCounts } = useAppData();
  return (
    <nav className={`pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper lg:hidden ${inChat ? 'hidden md:block' : ''}`} aria-label="Main navigation">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {MAIN_NAV.map((tab) => {
          const Icon = tab.icon;
          const count = badgeCounts[tab.badge] || 0;
          return (
            <li key={tab.path}>
              <NavLink
                to={tab.path}
                className={({ isActive }) => `relative flex min-h-[60px] flex-col items-center justify-center gap-1 text-[13px] leading-none -outline-offset-4 ${isActive ? 'font-bold text-ink' : 'font-medium text-muted'}`}
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute inset-x-3 top-0 h-[3px] bg-ink" />}
                    <span className="relative">
                      <Icon size={22} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
                      {count > 0 && (
                        <span className="absolute -right-3.5 -top-1.5 min-w-[1.25rem] rounded-full bg-ink px-1 text-center text-[13px] font-semibold leading-5 text-page ring-2 ring-paper">
                          {shown(count)}<span className="sr-only"> waiting in</span>
                        </span>
                      )}
                    </span>
                    {tab.name}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

const NotificationBell = () => {
  const navigate = useNavigate();
  const { notifications, badgeCounts } = useAppData();
  const recent = notifications.slice(0, 7);
  const unread = badgeCounts.notifications;
  return (
    <Menu
      width="w-[min(24rem,calc(100vw-1.5rem))]"
      role="dialog"
      label="Notifications"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-ink/[0.07] ${open ? 'bg-ink/[0.07]' : ''}`}
          aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
        >
          <Bell size={21} />
          {unread > 0 && <span className="absolute right-2 top-2 h-3 w-3 rounded-full border-2 border-page bg-ink" />}
        </button>
      )}
    >
      <div className="flex min-h-11 items-center justify-between gap-3 px-2.5">
        <p className="text-lg font-bold">Notifications</p>
        {unread > 0 && (
          <button type="button" onClick={(e) => { e.stopPropagation(); markAllNotificationsRead(notifications); }} className="text-link min-h-11 text-[15px]">
            Mark all read
          </button>
        )}
      </div>
      <div className="max-h-96 overflow-y-auto">
        {recent.length === 0 ? (
          <p className="px-4 py-8 text-center text-base text-muted">Nothing new.</p>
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
      <Link to="/notifications" className="mt-1 flex min-h-11 items-center justify-center rounded-lg text-base font-semibold hover:bg-sunk">
        See all
      </Link>
    </Menu>
  );
};

const AccountMenu = ({ onSignOut, onSwitch }) => {
  const { userProfile, currentUser, isAdmin } = useAuth();
  const { levelInfo, badgeCounts } = useAppData();
  const navigate = useNavigate();
  const name = userProfile?.fullName || currentUser?.displayName || 'Student';
  const hints = {
    '/achievements': `Level ${levelInfo.level}`,
    '/notifications': badgeCounts.notifications > 0 ? shown(badgeCounts.notifications) : undefined,
  };
  return (
    <Menu
      width="w-72"
      label="Account"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={`${getInitials(name)}, ${name}, account menu`}
          className="ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        >
          <Avatar name={name} uid={currentUser?.uid} avatarId={userProfile?.avatar} size="sm" />
        </button>
      )}
    >
      <div className="px-3 pb-2 pt-2">
        <p className="truncate text-lg font-bold leading-tight">{name}</p>
        <p className="truncate text-[15px] text-muted">{currentUser?.email}</p>
      </div>
      <MenuDivider />
      <MenuItem icon={Eye} onClick={() => navigate(`/student/${currentUser?.uid}`)}>View public profile</MenuItem>
      {ACCOUNT_NAV.map((item) => (
        <MenuItem key={item.path} icon={item.icon} hint={hints[item.path]} onClick={() => navigate(item.path)}>{item.name}</MenuItem>
      ))}
      <MenuItem icon={Settings2} onClick={() => navigate('/profile?tab=preferences')}>Preferences</MenuItem>
      {isAdmin && <MenuItem icon={ADMIN_NAV_ITEM.icon} onClick={() => navigate(ADMIN_NAV_ITEM.path)}>{ADMIN_NAV_ITEM.name}</MenuItem>}
      {usingEmulators && (
        <>
          <MenuDivider />
          <p className="px-3 pb-1 pt-1.5 text-sm font-semibold text-muted">Switch demo account</p>
          {DEMO_ACCOUNTS.filter((a) => a.email !== currentUser?.email).map((a) => (
            <MenuItem key={a.email} icon={Repeat} onClick={() => onSwitch(a.email)}>{a.name}</MenuItem>
          ))}
          <MenuItem icon={ShieldCheck} onClick={() => onSwitch(DEMO_ADMIN.email)}>Administrator</MenuItem>
        </>
      )}
      <MenuDivider />
      <MenuItem icon={LogOut} onClick={onSignOut}>Sign out</MenuItem>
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
    <p role="status" className="bg-ink px-4 py-2 text-center text-[15px] font-medium text-page">
      {hasOfflineCopy()
        ? "You're offline. This is what was saved last, and your changes will go through when you reconnect."
        : "You're offline. Stay signed in and keep this tab open, and your changes will go through when you reconnect."}
    </p>
  );
};

const AppShell = () => {
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const handleSignOut = useCallback(async () => {
    await logout();
    toast.info('Signed out');
    navigate('/login', { replace: true, state: { fromLogout: true } });
  }, [logout, navigate, toast]);

  // Demo mode: sign out, then let the login page sign straight in as the chosen account.
  const handleSwitch = useCallback(async (email) => {
    await logout();
    navigate('/login', { replace: true, state: { fromLogout: true, switchTo: email } });
  }, [logout, navigate]);

  // Messages fills the window and scrolls inside itself. On a phone an open
  // chat takes the tab bar's place.
  const isMessages = location.pathname.startsWith('/messages');
  const inChat = isMessages && location.pathname.length > '/messages/'.length;

  return (
    <div className={`bg-page text-ink ${isMessages ? 'flex h-dvh flex-col' : 'min-h-screen'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[95] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:text-page">
        Skip to content
      </a>
      <OfflineBanner />
      {usingEmulators && (
        <aside aria-label="Demo mode" className="border-b border-line bg-sunk px-4 py-1.5 text-center text-sm text-muted">
          Demo mode. Everything is saved on this computer only. Use start-live.bat for the real site.
        </aside>
      )}
      <SessionReminder />

      <header className="sticky top-0 z-30 border-b border-line bg-page">
        <div className="wrap flex h-16 items-center">
          <Link to="/dashboard" aria-label="Skill Swap home" className="mr-2 flex h-11 items-center xl:mr-5"><Logo /></Link>
          <TopNav />
          <div className="ml-auto flex items-center">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-11 min-w-11 items-center justify-center gap-2.5 rounded-lg text-base text-ink hover:bg-ink/[0.07] xl:mr-2 xl:h-10 xl:w-56 xl:justify-start xl:border xl:border-edge xl:px-3 xl:text-muted xl:hover:border-ink xl:hover:bg-transparent"
            >
              <Search size={21} className="xl:h-[18px] xl:w-[18px]" aria-hidden="true" />
              <span className="sr-only flex-1 text-left xl:not-sr-only">Search</span>
              <span className="hidden xl:block" aria-hidden="true"><Kbd>Ctrl K</Kbd></span>
            </button>
            <ThemeToggle />
            <NotificationBell />
            <AccountMenu onSignOut={handleSignOut} onSwitch={handleSwitch} />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className={`wrap outline-none ${isMessages ? `min-h-0 flex-1 lg:pb-0 ${inChat ? 'md:pb-[61px]' : 'pb-[61px]'}` : 'pb-28 pt-6 sm:pt-10 lg:pb-20'}`}>
        <Outlet />
      </main>

      <PhoneTabs inChat={inChat} />
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} onSignOut={handleSignOut} />
    </div>
  );
};

export default AppShell;
