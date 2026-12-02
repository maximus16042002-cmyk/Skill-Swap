import React from 'react';
import { getIcon } from '../ui/iconRegistry';
import { NOTIFICATION_TYPES } from '../../services/notificationService';
import { timeAgo } from '../../utils/format';

const TONE_CLASSES = {
  brand: 'bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
  emerald: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  rose: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
  gold: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
};

const NotificationItem = ({ notification, onClick, compact = false, actions }) => {
  const meta = NOTIFICATION_TYPES[notification.type] || { icon: 'Bell', tone: 'slate' };
  const Icon = getIcon(meta.icon);
  return (
    <div
      className={`group relative flex items-start gap-3 rounded-2xl transition-colors ${compact ? 'p-2.5' : 'p-3.5'} ${notification.read ? 'hover:bg-slate-50 dark:hover:bg-white/[0.03]' : 'bg-brand-50/70 hover:bg-brand-50 dark:bg-brand-500/[0.07] dark:hover:bg-brand-500/10'}`}
    >
      <button type="button" onClick={onClick} className="absolute inset-0 rounded-2xl" aria-label={notification.title} />
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONE_CLASSES[meta.tone]}`}>
        <Icon size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-sm leading-snug ${notification.read ? 'font-semibold text-slate-700 dark:text-slate-300' : 'font-bold text-slate-900 dark:text-white'}`}>
          {notification.title}
        </p>
        {notification.body && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{notification.body}</p>}
        <p className="mt-1 text-[11px] font-semibold text-slate-400">{timeAgo(notification.createdAt)}</p>
      </div>
      {!notification.read && (
        <span role="status" aria-label="Unread notification" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
      )}
      {actions && <div className="relative z-10 flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">{actions}</div>}
    </div>
  );
};

export default NotificationItem;
