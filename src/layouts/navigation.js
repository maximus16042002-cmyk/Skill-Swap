import {
  House,
  Search,
  ArrowLeftRight,
  MessageCircle,
  CalendarDays,
  Trophy,
  Award,
  UserRound,
  Bell,
  ShieldCheck,
} from 'lucide-react';

/**
 * Single source of truth for signed-in navigation. The five main pages sit in
 * the top bar (or the tab bar on phones), the rest live in the account menu,
 * and search reaches all of them. `badge` names a key in
 * AppDataContext.badgeCounts.
 */
export const MAIN_NAV = [
  { name: 'Home', path: '/dashboard', icon: House, keywords: 'home dashboard overview' },
  { name: 'Discover', path: '/discover', icon: Search, keywords: 'find search students mentors' },
  { name: 'Requests', path: '/requests', icon: ArrowLeftRight, badge: 'requests', keywords: 'swap proposals incoming sent' },
  { name: 'Messages', path: '/messages', icon: MessageCircle, badge: 'messages', keywords: 'chat inbox' },
  { name: 'Sessions', path: '/sessions', icon: CalendarDays, badge: 'sessions', keywords: 'calendar schedule meetings' },
];

export const ACCOUNT_NAV = [
  { name: 'Edit profile', path: '/profile', icon: UserRound, keywords: 'profile edit settings skills availability' },
  { name: 'Achievements', path: '/achievements', icon: Award, keywords: 'badges level xp' },
  { name: 'Leaderboard', path: '/leaderboard', icon: Trophy, keywords: 'ranking top xp' },
  { name: 'Notifications', path: '/notifications', icon: Bell, badge: 'notifications', keywords: 'alerts activity' },
];

export const ADMIN_NAV_ITEM = { name: 'Admin console', path: '/admin', icon: ShieldCheck, keywords: 'admin moderation analytics' };

export const ALL_NAV_ITEMS = [...MAIN_NAV, ...ACCOUNT_NAV];
