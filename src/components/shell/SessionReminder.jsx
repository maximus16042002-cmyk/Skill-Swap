import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { getSessionEnd, hasUserCompletedSession, otherParticipantName } from '../../utils/sessions';
import { toDate, formatTime, firstName, safeUrl } from '../../utils/format';

const SOON_MS = 60 * 60000;

/**
 * Slim banner across the app when one of your confirmed sessions starts within
 * the hour or is happening right now. Dismissible per session.
 */
const SessionReminder = () => {
  const { sessions, uid } = useAppData();
  const [now, setNow] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState(() => new Set());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const session = useMemo(() => (
    sessions
      .filter((s) => s.status === 'confirmed' && !dismissed.has(s.id) && !hasUserCompletedSession(s, uid))
      .map((s) => ({ s, start: toDate(s.scheduledAt)?.getTime() || 0, end: getSessionEnd(s)?.getTime() || 0 }))
      .filter(({ start, end }) => start - now <= SOON_MS && now < end)
      .sort((a, b) => a.start - b.start)[0] || null
  ), [sessions, dismissed, now, uid]);

  if (!session) return null;
  const { s, start, end } = session;
  const live = now >= start;
  const minutes = Math.max(1, Math.round((start - now) / 60000));
  const partner = firstName(otherParticipantName(s, uid));

  const link = s.mode === 'online' ? safeUrl(s.meetingLink) : null;
  const go = 'inline-flex min-h-11 shrink-0 items-center rounded-lg bg-page px-3 text-[15px] font-semibold text-ink hover:bg-page/90';

  return (
    <div className="bg-ink text-page" role="status">
      <div className="wrap flex items-center gap-3 py-0.5 text-[15px] leading-snug">
        <p className="min-w-0 flex-1">
          <strong className="font-semibold">{s.skill}</strong> with {partner}{' '}
          {live ? `is on now, until ${formatTime(end)}` : `starts in ${minutes} min, at ${formatTime(start)}`}
          {s.venue && <span className="hidden sm:inline">. {s.mode === 'online' ? 'Online' : String(s.venue).replace(' — ', ', ')}</span>}
        </p>
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className={go}>Join</a>
        ) : (
          <Link to="/sessions" className={go}>View</Link>
        )}
        <button type="button" onClick={() => setDismissed((d) => new Set(d).add(s.id))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg opacity-75 hover:opacity-100" aria-label="Dismiss reminder">
          <X size={18} />
        </button>
      </div>
    </div>
  );
};

export default SessionReminder;
