import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarDays, CalendarPlus, List, ChevronLeft, ChevronRight, Hourglass, BellRing, PartyPopper, History, Clock4, Timer, CheckCircle2, Star } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { PageHeader, Tabs, EmptyState, StatTile, CardSkeleton } from '../components/ui/primitives';
import Button from '../components/common/Button';
import SessionCard from '../components/features/SessionCard';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import ReviewModal from '../components/features/ReviewModal';
import { buildMonthGrid } from '../utils/sessions';
import { isSameDay, toDate, dayLabel } from '../utils/format';

const Group = ({ title, icon: Icon, sessions, onReview, tone = 'text-slate-500', hint }) => {
  if (!sessions.length) return null;
  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <Icon size={16} className={tone} />
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">{title}</h2>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-black text-slate-600 dark:bg-white/10 dark:text-slate-300">{sessions.length}</span>
        {hint && <span className="text-xs text-slate-400">· {hint}</span>}
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        {sessions.map((s, i) => <SessionCard key={s.id} session={s} index={i} onReview={onReview} />)}
      </div>
    </section>
  );
};

const CalendarView = ({ sessions, onReview }) => {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selected, setSelected] = useState(() => new Date());

  const grid = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor]);
  const visible = sessions.filter((s) => !['declined', 'cancelled'].includes(s.status));
  const forDay = (d) => visible.filter((s) => isSameDay(s.scheduledAt, d));
  const selectedSessions = forDay(selected).sort((a, b) => toDate(a.scheduledAt) - toDate(b.scheduledAt));
  const monthName = new Date(cursor.year, cursor.month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const shift = (delta) => setCursor((c) => {
    const d = new Date(c.year, c.month + delta, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const dotTone = {
    proposed: 'bg-amber-400',
    confirmed: 'bg-emerald-500',
    completed: 'bg-brand-500',
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="surface p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">{monthName}</h2>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => shift(-1)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Previous month"><ChevronLeft size={18} /></button>
            <button type="button" onClick={() => { const d = new Date(); setCursor({ year: d.getFullYear(), month: d.getMonth() }); setSelected(d); }} className="rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">Today</button>
            <button type="button" onClick={() => shift(1)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Next month"><ChevronRight size={18} /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-black uppercase tracking-wider text-slate-400">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {grid.map((d) => {
            const inMonth = d.getMonth() === cursor.month;
            const today = isSameDay(d, new Date());
            const isSelected = isSameDay(d, selected);
            const items = forDay(d);
            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => setSelected(d)}
                className={`relative flex min-h-[4.5rem] flex-col items-start rounded-xl border p-1.5 text-left transition sm:min-h-[5.5rem] ${isSelected ? 'border-brand-400 bg-brand-50 ring-2 ring-brand-500/20 dark:border-brand-400/50 dark:bg-brand-500/10' : 'border-transparent hover:bg-slate-50 dark:hover:bg-white/[0.03]'} ${inMonth ? '' : 'opacity-40'}`}
                aria-label={`${d.toDateString()}${items.length ? `, ${items.length} sessions` : ''}`}
              >
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${today ? 'bg-carmel-600 text-white' : 'text-slate-700 dark:text-slate-200'}`}>{d.getDate()}</span>
                <div className="mt-1 hidden w-full space-y-0.5 sm:block">
                  {items.slice(0, 2).map((s) => (
                    <span key={s.id} className={`block truncate rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white ${dotTone[s.status] || 'bg-slate-400'}`}>{s.skill}</span>
                  ))}
                  {items.length > 2 && <span className="block text-[10px] font-bold text-slate-400">+{items.length - 2} more</span>}
                </div>
                <div className="mt-auto flex gap-0.5 sm:hidden">
                  {items.slice(0, 3).map((s) => <span key={s.id} className={`h-1.5 w-1.5 rounded-full ${dotTone[s.status] || 'bg-slate-400'}`} />)}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-[11px] font-semibold text-slate-500">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> Proposed</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Confirmed</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-500" /> Completed</span>
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">{dayLabel(selected)}</h3>
        {selectedSessions.length ? (
          <div className="space-y-3">{selectedSessions.map((s, i) => <SessionCard key={s.id} session={s} index={i} compact onReview={onReview} />)}</div>
        ) : (
          <div className="surface"><EmptyState compact icon={CalendarDays} title="Nothing scheduled" description="Pick another day or propose a new session." /></div>
        )}
      </div>
    </div>
  );
};

const SessionsPage = () => {
  const [params, setParams] = useSearchParams();
  const { sessions, sessionGroups, sessionsToReview, ready, uid } = useAppData();
  const [view, setView] = useState('list');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [reviewSession, setReviewSession] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('all');

  useEffect(() => {
    if (params.get('new') === '1') {
      setScheduleOpen(true);
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const completed = sessions.filter((s) => s.status === 'completed');
  const minutes = completed.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
  const taught = completed.filter((s) => s.proposedBy === uid).length;
  const history = sessionGroups.past.filter((s) => historyFilter === 'all' || s.status === historyFilter);

  return (
    <div>
      <PageHeader
        eyebrow="Study sessions"
        title="Sessions"
        icon={CalendarDays}
        description="Propose times, confirm invites, add sessions to your calendar and review partners afterwards."
        actions={(
          <>
            <Tabs size="sm" layoutId="sessions-view" value={view} onChange={setView} tabs={[{ id: 'list', label: 'List', icon: List }, { id: 'calendar', label: 'Calendar', icon: CalendarDays }]} />
            <Button onClick={() => setScheduleOpen(true)}><CalendarPlus size={16} /> Schedule</Button>
          </>
        )}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Clock4} label="Upcoming" value={sessionGroups.upcoming.length} hint="Confirmed sessions" tone="emerald" />
        <StatTile icon={CheckCircle2} label="Completed" value={completed.length} hint={`${taught} you proposed`} tone="brand" />
        <StatTile icon={Timer} label="Hours exchanged" value={(minutes / 60).toFixed(minutes % 60 ? 1 : 0)} hint="Across completed sessions" tone="violet" />
        <StatTile icon={Star} label="To review" value={sessionsToReview.length} hint="Earn 25 XP each" tone="gold" />
      </div>

      {!ready.sessions ? (
        <div className="grid gap-3 xl:grid-cols-2"><CardSkeleton /><CardSkeleton /></div>
      ) : sessions.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={CalendarDays}
            title="No sessions yet"
            description="Once a swap is accepted, propose a time to meet on campus or online. Your partner confirms with one tap."
            action={<Button onClick={() => setScheduleOpen(true)}><CalendarPlus size={16} /> Schedule your first session</Button>}
          />
        </div>
      ) : view === 'calendar' ? (
        <CalendarView sessions={sessions} onReview={setReviewSession} />
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
          <Group title="Needs your response" icon={BellRing} tone="text-amber-500" sessions={sessionGroups.needsResponse} onReview={setReviewSession} />
          <Group title="Ready to complete" icon={PartyPopper} tone="text-gold-500" hint="Both students must press Session complete to approve" sessions={sessionGroups.toComplete} onReview={setReviewSession} />
          <Group title="Upcoming" icon={Clock4} tone="text-emerald-500" sessions={sessionGroups.upcoming} onReview={setReviewSession} />
          <Group title="Waiting on partner" icon={Hourglass} tone="text-slate-400" sessions={sessionGroups.awaitingPartner} onReview={setReviewSession} />
          {sessionGroups.past.length > 0 && (
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <History size={16} className="text-slate-400" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">History</h2>
                </div>
                <div className="flex gap-1.5">
                  {['all', 'completed', 'cancelled', 'declined'].map((f) => (
                    <button key={f} type="button" onClick={() => setHistoryFilter(f)} className={`chip capitalize ${historyFilter === f ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>{f}</button>
                  ))}
                </div>
              </div>
              <div className="grid gap-3 xl:grid-cols-2">
                {history.map((s, i) => <SessionCard key={s.id} session={s} index={i} onReview={setReviewSession} />)}
              </div>
            </section>
          )}
        </motion.div>
      )}

      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
      <ReviewModal open={Boolean(reviewSession)} session={reviewSession} onClose={() => setReviewSession(null)} />
    </div>
  );
};

export default SessionsPage;
