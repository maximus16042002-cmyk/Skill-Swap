import React from 'react';
import { getIcon } from '../ui/iconRegistry';
import { NOTIFICATION_TYPES } from '../../services/notificationService';
import { timeAgo } from '../../utils/format';

const NotificationItem = ({ notification, onClick, compact = false, actions }) => {
  const Icon = getIcon((NOTIFICATION_TYPES[notification.type] || {}).icon);
  return (
    <div className={`group relative flex items-start gap-3 rounded-lg transition-colors hover:bg-sunk ${compact ? 'p-2.5' : 'p-3.5'}`}>
      <button type="button" onClick={onClick} className="absolute inset-0 rounded-lg -outline-offset-2" aria-label={notification.title} />
      <Icon size={20} className={`mt-0.5 shrink-0 ${notification.read ? 'text-muted' : 'text-ink'}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={`text-base leading-snug ${notification.read ? 'text-muted' : 'font-semibold text-ink'}`}>
          {notification.title}
        </p>
        {notification.body && <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-muted">{notification.body}</p>}
        <p className="mt-1 text-sm text-muted">{timeAgo(notification.createdAt)}</p>
      </div>
      {!notification.read && (
        <span role="status" aria-label="Unread notification" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-ink" />
      )}
      {actions && <div className="relative z-10 flex shrink-0 items-center gap-1 focus-within:opacity-100 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100">{actions}</div>}
    </div>
  );
};

export default NotificationItem;
