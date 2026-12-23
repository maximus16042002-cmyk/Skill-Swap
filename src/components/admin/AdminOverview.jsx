import React, { useMemo } from 'react';
import { Star } from 'lucide-react';
import Avatar from '../ui/Avatar';
import { BarList, DayColumns } from './Charts';
import { STATUS } from './status';
import { rankStudents } from '../../utils/gamification';
import { formatLength, pluralize, shortCourse, toMillis } from '../../utils/format';

const DAY = 86400000;

const countBy = (items, pick) => {
  const counts = new Map();
  items.forEach((item) => [].concat(pick(item)).filter(Boolean).forEach((k) => counts.set(k, (counts.get(k) || 0) + 1)));
  return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
};

const lastTwoWeeks = (requests) => Array.from({ length: 14 }, (_, i) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (13 - i));
  const from = start.getTime();
  return {
    label: start.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }),
    short: i === 13 ? 'Today' : start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
    value: requests.filter((r) => { const t = toMillis(r.createdAt); return t >= from && t < from + DAY; }).length,
  };
});

const Figure = ({ label, value, note }) => (
  <div className="border-t border-line pt-4">
    <dt className="text-base">{label}</dt>
    <dd className="mt-1.5 text-[2.5rem] font-bold leading-none tabular-nums sm:text-5xl">{value}</dd>
    <dd className="mt-2 text-base leading-snug text-muted">{note}</dd>
  </div>
);

const Part = ({ title, children, className = '' }) => (
  <section className={className}>
    <h2 className="text-2xl font-bold leading-tight">{title}</h2>
    <div className="mt-5">{children}</div>
  </section>
);

const AdminOverview = ({ data: { students, requests, sessions, reviews } }) => {
  const s = useMemo(() => {
    const answered = requests.filter((r) => r.status === 'accepted' || r.status === 'rejected');
    const met = sessions.filter((x) => x.status === 'completed');
    return {
      active: students.filter((x) => toMillis(x.lastActiveAt) >= Date.now() - 7 * DAY).length,
      saidYes: answered.length ? Math.round((answered.filter((r) => r.status === 'accepted').length / answered.length) * 100) : null,
      met: met.length,
      minutes: met.reduce((sum, x) => sum + (Number(x.durationMinutes) || 0), 0),
      rating: reviews.length ? reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length : null,
      byDay: lastTwoWeeks(requests),
      byStatus: Object.entries(STATUS).map(([id, { label }]) => ({ label, value: requests.filter((r) => r.status === id).length })),
      byCourse: countBy(students, (x) => shortCourse(x.course)).slice(0, 8),
      taught: countBy(students, (x) => x.skillsToTeach || []).slice(0, 8),
      wanted: countBy(students, (x) => x.skillsToLearn || []).slice(0, 8),
      top: rankStudents(students, reviews).slice(0, 5),
    };
  }, [students, requests, sessions, reviews]);

  return (
    <div className="space-y-14">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4 lg:gap-x-10">
        <Figure label="Students" value={students.length} note={`${s.active} active in the last 7 days`} />
        <Figure label="Swap requests" value={requests.length} note={s.saidYes === null ? 'None answered yet' : `${s.saidYes}% of the answers were yes`} />
        <Figure label="Sessions done" value={s.met} note={s.met ? `${formatLength(s.minutes)} together` : 'None yet'} />
        <Figure label="Average rating" value={s.rating === null ? 'None' : s.rating.toFixed(1)} note={`From ${pluralize(reviews.length, 'review')}`} />
      </dl>

      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Part title="Requests in the last 14 days">
          <DayColumns data={s.byDay} caption="Swap requests sent on each of the last 14 days" unit={['request', 'requests']} />
        </Part>
        <Part title="How they ended up">
          <BarList data={s.byStatus} share label="Swap requests by answer" />
        </Part>
      </div>

      <div className="grid gap-x-16 gap-y-14 border-t border-line pt-10 md:grid-cols-2 lg:grid-cols-3">
        <Part title="What people teach"><BarList data={s.taught} side="give" label="Most taught skills" /></Part>
        <Part title="What people want to learn"><BarList data={s.wanted} side="get" label="Most wanted skills" /></Part>
        <Part title="What they study"><BarList data={s.byCourse} label="Students by course" /></Part>
      </div>

      <Part title="Most XP" className="border-t border-line pt-10">
        <ol className="border-t border-line">
          {s.top.map((x) => (
            <li key={x.uid} className="flex items-center gap-3 border-b border-line py-3 sm:gap-5">
              <span className="w-6 text-xl font-bold tabular-nums">{x.rank}</span>
              <Avatar name={x.fullName} uid={x.uid} avatarId={x.avatar} size="md" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold leading-snug [overflow-wrap:anywhere]">{x.fullName}</span>
                <span className="block text-base leading-snug text-muted">{shortCourse(x.course)}</span>
              </span>
              {x.rating && <span className="hidden items-center gap-1.5 text-base sm:flex"><Star size={18} className="fill-ink" aria-label="Rated" /> <span className="font-semibold tabular-nums">{x.rating.average.toFixed(1)}</span></span>}
              <span className="w-24 text-right text-lg font-bold tabular-nums">{x.xp} <span className="text-base font-medium">XP</span></span>
            </li>
          ))}
        </ol>
      </Part>
    </div>
  );
};

export default AdminOverview;
