import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Mail, MailOpen, BellRing } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, Tabs, EmptyState, Switch, CardSkeleton } from '../components/ui/primitives';
import NotificationItem from '../components/shell/NotificationItem';
import {
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearNotifications,
} from '../services/notificationService';
import { dayLabel, isSameDay } from '../utils/format';
import { readPreference, writePreference } from '../utils/preferences';

const NotificationsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { notifications, unreadNotifications, ready } = useAppData();
  const [filter, setFilter] = useState('all');
  const [desktop, setDesktop] = useState(() => readPreference('desktopNotifications', false) && typeof Notification !== 'undefined' && Notification.permission === 'granted');

  const list = filter === 'unread' ? unreadNotifications : notifications;

  const groups = useMemo(() => {
    const out = [];
    list.forEach((n) => {
      const label = dayLabel(n.createdAt) || 'Earlier';
      const last = out[out.length - 1];
      if (last && (last.label === label || isSameDay(last.items[0].createdAt, n.createdAt))) last.items.push(n);
      else out.push({ label, items: [n] });
    });
    return out;
  }, [list]);

  const toggleDesktop = async (on) => {
    if (on) {
      if (typeof Notification === 'undefined') {
        toast.error('This browser does not support desktop notifications');
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        toast.error('Permission denied', { description: 'Enable notifications for this site in your browser settings.' });
        return;
      }
    }
    setDesktop(on);
    writePreference('desktopNotifications', on);
    toast.success(on ? 'Desktop alerts on' : 'Desktop alerts off', { duration: 2000 });
  };

  const readOnes = notifications.filter((n) => n.read);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Activity"
        title="Notifications"
        icon={Bell}
        description="Requests, session updates and reviews — all in one place, in real time."
        actions={(
          <>
            <button type="button" disabled={!unreadNotifications.length} onClick={() => markAllNotificationsRead(notifications)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-white disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
              <CheckCheck size={14} /> Mark all read
            </button>
            <button type="button" disabled={!readOnes.length} onClick={() => clearNotifications(readOnes).then(() => toast.info('Cleared read notifications'))} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-white disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
              <Trash2 size={14} /> Clear read
            </button>
          </>
        )}
      />

      <div className="surface mb-5 p-4">
        <Switch id="desktop-alerts" checked={desktop} onChange={toggleDesktop} label="Desktop alerts" description="Get a system notification for new activity while Skill Swap is in a background tab." />
      </div>

      <Tabs
        layoutId="notif-tabs"
        className="mb-5"
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'all', label: 'All', icon: Bell, count: notifications.length },
          { id: 'unread', label: 'Unread', icon: BellRing, count: unreadNotifications.length },
        ]}
      />

      {!ready.notifications ? (
        <div className="space-y-3"><CardSkeleton lines={1} /><CardSkeleton lines={1} /></div>
      ) : groups.length === 0 ? (
        <div className="surface">
          <EmptyState icon={Bell} title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'} description="We'll let you know when someone sends a request, confirms a session or reviews you." />
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={`${g.label}-${g.items[0].id}`}>
              <h2 className="mb-2 px-1 text-[11px] font-black uppercase tracking-widest text-slate-400">{g.label}</h2>
              <div className="surface space-y-0.5 p-2">
                {g.items.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onClick={() => {
                      if (!n.read) markNotificationRead(n.id);
                      navigate(n.link || '/dashboard');
                    }}
                    actions={(
                      <>
                        <button type="button" onClick={() => markNotificationRead(n.id, !n.read)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white" aria-label={n.read ? 'Mark as unread' : 'Mark as read'}>
                          {n.read ? <Mail size={15} /> : <MailOpen size={15} />}
                        </button>
                        <button type="button" onClick={() => deleteNotification(n.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" aria-label="Delete notification">
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
