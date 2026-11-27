import {
  LayoutDashboard,
  Compass,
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
 * Single source of truth for authenticated navigation (sidebar, mobile drawer,
 * command palette). `badge` names a key in AppDataContext.badgeCounts.
 */
export const NAV_SECTIONS = [
  {
    title: 'Exchange',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, keywords: 'home overview' },
      { name: 'Discover', path: '/discover', icon: Compass, keywords: 'find search students mentors' },
      { name: 'Requests', path: '/requests', icon: ArrowLeftRight, badge: 'requests', keywords: 'swap proposals incoming sent' },
      { name: 'Messages', path: '/messages', icon: MessageCircle, badge: 'messages', keywords: 'chat inbox' },
      { name: 'Sessions', path: '/sessions', icon: CalendarDays, badge: 'sessions', keywords: 'calendar schedule meetings' },
    ],
  },
  {
    title: 'Community',
    items: [
      { name: 'Leaderboard', path: '/leaderboard', icon: Trophy, keywords: 'ranking top xp' },
      { name: 'Achievements', path: '/achievements', icon: Award, keywords: 'badges level xp' },
    ],
  },
  {
    title: 'You',
    items: [
      { name: 'Profile', path: '/profile', icon: UserRound, keywords: 'edit settings skills availability' },
      { name: 'Notifications', path: '/notifications', icon: Bell, badge: 'notifications', keywords: 'alerts activity' },
    ],
  },
];

export const ADMIN_NAV_ITEM = { name: 'Admin Console', path: '/admin', icon: ShieldCheck, keywords: 'admin moderation analytics' };

export const MOBILE_TABS = [
  { name: 'Home', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Discover', path: '/discover', icon: Compass },
  { name: 'Messages', path: '/messages', icon: MessageCircle, badge: 'messages' },
  { name: 'Sessions', path: '/sessions', icon: CalendarDays, badge: 'sessions' },
];

export const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);
