import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, MailOpen, MoreHorizontal, Trash2 } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Menu, { MenuItem } from '../components/ui/Menu';
import { PageHeader, Tabs, EmptyState, Skeleton } from '../components/ui/primitives';
import NotificationItem from '../components/shell/NotificationItem';
import DesktopAlerts from '../components/features/DesktopAlerts';
import {
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearNotifications,
} from '../services/notificationService';
import { dayLabel, pluralize } from '../utils/format';

/** Newest first, one group for each day. */
const byDay = (list) => {
  const days = [];
  list.forEach((n) => {
    const label = dayLabel(n.createdAt) || 'Earlier';
    if (days[days.length - 1]?.label === label) days[days.length - 1].items.push(n);
    else days.push({ label, items: [n] });
  });
  return days;
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { notifications, unreadNotifications, ready } = useAppData();
  const [filter, setFilter] = useState('all');
  const list = filter === 'unread' ? unreadNotifications : notifications;
  const days = useMemo(() => byDay(list), [list]);
  const read = notifications.filter((n) => n.read);

  const attempt = async (action, done) => {
    try {
      await action();
      if (done) toast.success(done);
    } catch (err) {
      toast.error('That didn’t work', { description: err.message });
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Swap requests, session changes and reviews."
        actions={(
          <>
            <Button variant="outline" disabled={!unreadNotifications.length} onClick={() => attempt(() => markAllNotificationsRead(notifications))}>Mark all as read</Button>
            <Button variant="ghost" disabled={!read.length} onClick={() => attempt(() => clearNotifications(read), `Deleted ${pluralize(read.length, 'notification')}`)}>Delete read ones</Button>
          </>
        )}
      />
      <Tabs
        layoutId="notification-tabs"
        label="Which notifications"
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'all', label: 'All', count: notifications.length },
          { id: 'unread', label: 'Unread', count: unreadNotifications.length },
        ]}
      />

      <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          {!ready.notifications ? (
            <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : days.length === 0 ? (
            <EmptyState
              title={filter === 'unread' ? 'You’re up to date' : 'Nothing here yet'}
              description="You’ll hear when someone asks to swap, answers a session or reviews you."
            />
          ) : (
            <div className="space-y-10">
              {days.map((day) => (
                <section key={`${day.label}-${day.items[0].id}`}>
                  <h2 className="text-2xl font-bold">{day.label}</h2>
                  <ul className="mt-3 border-t border-line">
                    {day.items.map((n) => (
                      <li key={n.id} className="border-b border-line py-1">
                        <NotificationItem
                          notification={n}
                          onClick={() => {
                            if (!n.read) markNotificationRead(n.id);
                            navigate(n.link || '/dashboard');
                          }}
                          actions={(
                            <Menu
                              width="w-52"
                              label={`Choices for ${n.title}`}
                              trigger={({ open, toggle }) => (
                                <Button variant="ghost" size="icon" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={`Choices for ${n.title}`}><MoreHorizontal size={20} aria-hidden="true" /></Button>
                              )}
                            >
                              <MenuItem icon={n.read ? Mail : MailOpen} onClick={() => attempt(() => markNotificationRead(n.id, !n.read))}>{n.read ? 'Mark as unread' : 'Mark as read'}</MenuItem>
                              <MenuItem icon={Trash2} danger onClick={() => attempt(() => deleteNotification(n.id))}>Delete</MenuItem>
                            </Menu>
                          )}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start"><DesktopAlerts /></aside>
      </div>
    </div>
  );
};

export default NotificationsPage;
