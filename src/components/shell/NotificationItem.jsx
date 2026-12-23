import React from 'react';
import { getIcon } from '../ui/iconRegistry';
import { NOTIFICATION_TYPES } from '../../services/notificationService';
import { timeAgo } from '../../utils/format';

const NotificationItem = ({ notification: n, onClick, compact = false, actions }) => {
  const Icon = getIcon((NOTIFICATION_TYPES[n.type] || {}).icon);
  return (
    <div className="flex items-start gap-1">
      <div className={`relative flex min-w-0 flex-1 items-start gap-3 rounded-lg transition-colors hover:bg-sunk ${compact ? 'p-2.5' : 'px-2 py-3 sm:px-3'}`}>
        <button type="button" onClick={onClick} className="absolute inset-0 rounded-lg -outline-offset-2" aria-label={n.title} />
        <Icon size={20} className={`mt-0.5 shrink-0 ${n.read ? 'text-muted' : 'text-ink'}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className={`leading-snug [overflow-wrap:anywhere] ${compact ? 'text-base' : 'text-lg'} ${n.read ? 'text-muted' : 'font-semibold text-ink'}`}>{n.title}</p>
          {n.body && <p className={`mt-0.5 line-clamp-2 leading-snug text-muted [overflow-wrap:anywhere] ${compact ? 'text-[15px]' : 'text-base'}`}>{n.body}</p>}
          <p className="mt-1 text-sm text-muted">{timeAgo(n.createdAt)}</p>
        </div>
        {!n.read && <span role="img" aria-label="Unread" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-ink" />}
      </div>
      {actions && <div className="shrink-0 pt-1.5">{actions}</div>}
    </div>
  );
};

export default NotificationItem;
