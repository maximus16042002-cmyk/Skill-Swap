import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { PageHeader, Tabs, EmptyState } from '../components/ui/primitives';
import { MatchRowSkeleton } from '../components/swap/MatchRow';
import Button from '../components/common/Button';
import SessionRow from '../components/features/SessionRow';
import SessionCalendar from '../components/features/SessionCalendar';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import ReviewModal from '../components/features/ReviewModal';
import { formatLength, pluralize } from '../utils/format';

const Group = ({ id, title, note, sessions, onReview }) => {
  if (!sessions.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-2xl font-bold sm:text-3xl">{title}</h2>
      {note && <p className="mt-1 max-w-2xl text-base text-muted sm:text-lg">{note}</p>}
      <ul className="match-list mt-4 border-t border-line">
        {sessions.map((s) => <SessionRow key={s.id} session={s} onReview={onReview} />)}
      </ul>
    </section>
  );
};

/** "2 sessions coming up. 3 done so far, 4 hours in all." */
const soFar = ({ onNow, upcoming }, completed) => {
  const minutes = completed.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
  return [
    upcoming.length ? `${pluralize(upcoming.length, 'session')} coming up.` : !onNow.length && 'Nothing coming up.',
    completed.length > 0 && `${completed.length} done so far, ${formatLength(minutes)} in all.`,
  ].filter(Boolean).join(' ');
};

const SessionsPage = () => {
  const [params, setParams] = useSearchParams();
  const { sessions, sessionGroups, sessionsToReview, ready } = useAppData();
  const [view, setView] = useState('list');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [reviewSession, setReviewSession] = useState(null);
  const [pastFilter, setPastFilter] = useState('all');

  useEffect(() => {
    if (params.get('new') === '1') {
      setScheduleOpen(true);
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const completed = sessions.filter((s) => s.status === 'completed');
  const toReview = new Set(sessionsToReview.map((s) => s.id));
  const past = sessionGroups.past.filter((s) => !toReview.has(s.id));
  const count = (status) => past.filter((s) => s.status === status).length;
  const shownPast = past.filter((s) => pastFilter === 'all' || s.status === pastFilter);

  return (
    <div>
      <PageHeader
        title="Sessions"
        description={ready.sessions && sessions.length ? soFar(sessionGroups, completed) : 'The times you’ve agreed to meet.'}
        actions={<Button size="lg" onClick={() => setScheduleOpen(true)}>Schedule a session</Button>}
      />

      {!ready.sessions ? (
        <div className="match-list border-t border-line"><MatchRowSkeleton /><MatchRowSkeleton /></div>
      ) : sessions.length === 0 ? (
        <div className="border-t border-line">
          <EmptyState title="No sessions yet" description="Once someone says yes to a swap, suggest a time to meet on campus or online. They confirm it, and it shows up here." />
        </div>
      ) : (
        <>
          <Tabs className="mb-8" layoutId="sessions-view" label="View" value={view} onChange={setView} tabs={[{ id: 'list', label: 'List' }, { id: 'calendar', label: 'Calendar' }]} />
          {view === 'calendar' ? (
            <SessionCalendar sessions={sessions} onReview={setReviewSession} />
          ) : (
            <div className="space-y-14">
              <Group id="on-now" title="On now" note="When you’ve finished, both of you mark it as done." sessions={sessionGroups.onNow} onReview={setReviewSession} />
              <Group id="needs-answer" title="Needs your answer" sessions={sessionGroups.needsResponse} onReview={setReviewSession} />
              <Group id="did-you-meet" title="Did you meet?" note="You both mark a session as done. After that you can review each other." sessions={sessionGroups.toComplete} onReview={setReviewSession} />
              <Group id="how-was-it" title="How was it?" note="A review helps them find more swaps, and earns you 25 XP." sessions={sessionsToReview} onReview={setReviewSession} />
              <Group id="coming-up" title="Coming up" sessions={sessionGroups.upcoming} onReview={setReviewSession} />
              <Group id="waiting-for-them" title="Waiting for them" sessions={sessionGroups.awaitingPartner} onReview={setReviewSession} />
              {past.length > 0 && (
                <section aria-labelledby="past">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                    <h2 id="past" className="text-2xl font-bold sm:text-3xl">Past sessions</h2>
                    <label className="flex items-center text-base text-muted">
                      Show
                      <select value={pastFilter} onChange={(e) => setPastFilter(e.target.value)} className="min-h-11 cursor-pointer rounded-lg bg-page pl-1.5 pr-1 font-semibold text-ink">
                        <option value="all">All ({past.length})</option>
                        <option value="completed">Done ({count('completed')})</option>
                        <option value="cancelled">Cancelled ({count('cancelled')})</option>
                        <option value="declined">Declined ({count('declined')})</option>
                        <option value="proposed">Not confirmed ({count('proposed')})</option>
                      </select>
                    </label>
                  </div>
                  {shownPast.length ? (
                    <ul className="match-list mt-3 border-t border-line">
                      {shownPast.map((s) => <SessionRow key={s.id} session={s} onReview={setReviewSession} />)}
                    </ul>
                  ) : <p className="mt-3 border-t border-line pt-5 text-lg text-muted">None of those.</p>}
                </section>
              )}
            </div>
          )}
        </>
      )}

      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
      <ReviewModal open={Boolean(reviewSession)} session={reviewSession} onClose={() => setReviewSession(null)} />
    </div>
  );
};

export default SessionsPage;
