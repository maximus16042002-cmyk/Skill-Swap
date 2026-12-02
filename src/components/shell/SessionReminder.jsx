import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlarmClock, Radio, MapPin, Video, X, ArrowRight } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { getSessionEnd, otherParticipantName } from '../../utils/sessions';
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
      .filter((s) => s.status === 'confirmed' && !dismissed.has(s.id))
      .map((s) => ({ s, start: toDate(s.scheduledAt)?.getTime() || 0, end: getSessionEnd(s)?.getTime() || 0 }))
      .filter(({ start, end }) => start - now <= SOON_MS && now < end)
      .sort((a, b) => a.start - b.start)[0] || null
  ), [sessions, dismissed, now]);

  if (!session) return null;
  const { s, start, end } = session;
  const live = now >= start;
  const minutes = Math.max(1, Math.round((start - now) / 60000));
  const partner = firstName(otherParticipantName(s, uid));

  return (
    <AnimatePresence>
      <motion.div
        key={s.id}
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className={`overflow-hidden text-white ${live ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600' : 'bg-gradient-to-r from-brand-700 via-violet-700 to-carmel-700'}`}
        role="status"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 text-xs sm:text-sm lg:pl-72">
          <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
            {live ? <Radio size={15} /> : <AlarmClock size={15} />}
            {live && <span className="absolute inset-0 animate-pulse-ring rounded-lg bg-white/30" />}
          </span>
          <p className="min-w-0 flex-1 truncate">
            <strong className="font-black">{s.skill}</strong> with {partner}{' '}
            {live ? <>is happening now · ends {formatTime(end)}</> : <>starts in <strong>{minutes} min</strong> ({formatTime(start)})</>}
            <span className="hidden sm:inline">
              {' · '}
              {s.mode === 'online' ? <Video size={13} className="mb-0.5 inline" /> : <MapPin size={13} className="mb-0.5 inline" />} {s.venue}
            </span>
          </p>
          {s.mode === 'online' && safeUrl(s.meetingLink) ? (
            <a href={safeUrl(s.meetingLink)} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-black text-slate-900 hover:bg-amber-50">
              Join <ArrowRight size={13} />
            </a>
          ) : (
            <Link to="/sessions" className="flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-black text-slate-900 hover:bg-amber-50">
              View <ArrowRight size={13} />
            </Link>
          )}
          <button type="button" onClick={() => setDismissed((d) => new Set(d).add(s.id))} className="shrink-0 rounded-lg p-1 hover:bg-white/15" aria-label="Dismiss reminder">
            <X size={15} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SessionReminder;
