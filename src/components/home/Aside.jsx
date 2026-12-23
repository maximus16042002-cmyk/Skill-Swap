import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Button from '../common/Button';
import { buttonClass } from '../common/buttonStyles';
import SwapSlip, { SwapArrow } from '../swap/SwapSlip';
import NotificationItem from '../shell/NotificationItem';
import { useAppData } from '../../context/AppDataContext';
import { markNotificationRead } from '../../services/notificationService';
import { calculateProfileCompletion, getProfileChecklist } from '../../utils/profile';
import { Pill } from '../ui/primitives';
import { ANNOUNCEMENT_KINDS } from '../../services/announcementService';
import { dayLabel, firstName, formatLength, formatTime, timeAgo, toDate } from '../../utils/format';
import { otherParticipantName, whoTeaches } from '../../utils/sessions';

const Heading = ({ id, children, to, link }) => (
  <div className="flex items-baseline justify-between gap-4">
    <h2 id={id} className="text-2xl font-bold">{children}</h2>
    {to && <Link to={to} className="text-link -my-3 -mr-2 inline-flex min-h-11 shrink-0 items-center px-2 text-base">{link}</Link>}
  </div>
);

const bigDay = (when) => {
  const label = dayLabel(when);
  if (label === 'Today' || label === 'Tomorrow') return label;
  const thisWeek = when.getTime() - Date.now() < 6 * 86400000;
  return when.toLocaleDateString(undefined, thisWeek ? { weekday: 'long' } : { day: 'numeric', month: 'long' });
};

export const NextSession = ({ onSchedule, canSchedule }) => {
  const { nextSession, uid, me, requests } = useAppData();
  if (!nextSession) {
    return (
      <section aria-labelledby="next-session">
        <Heading id="next-session">Next session</Heading>
        <p className="mt-1.5 text-lg text-muted">
          {canSchedule ? 'Nothing booked yet. Pick a time and place with someone you’re swapping with.' : 'Once someone says yes, you can pick a time and place here.'}
        </p>
        {canSchedule && <Button variant="outline" onClick={onSchedule} className="mt-4">Schedule a session</Button>}
      </section>
    );
  }
  const when = toDate(nextSession.scheduledAt);
  const them = firstName(otherParticipantName(nextSession, uid));
  const teacher = whoTeaches(nextSession, { ...me, uid }, requests);
  return (
    <section aria-labelledby="next-session" className="surface p-5">
      <h2 id="next-session" className="text-lg font-semibold text-muted">Next session</h2>
      <p className="mt-1 text-[2rem] font-bold leading-[1.1]">
        {bigDay(when)}, <span className="whitespace-nowrap">{formatTime(when)}</span>
      </p>
      {teacher ? (
        <SwapArrow
          className="mt-4"
          side={teacher === 'them' ? 'get' : 'give'}
          who={teacher === 'them' ? `${them} teaches you` : `You teach ${them}`}
          what={nextSession.skill}
        />
      ) : <p className="mt-3 text-lg font-bold">{nextSession.skill} with {them}</p>}
      <p className="mt-3 text-base">{String(nextSession.venue || '').replace(' — ', ', ')}</p>
      <p className="text-base text-muted">{when.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, {formatLength(nextSession.durationMinutes)}</p>
      <div className="mt-4 flex gap-2">
        <Link to="/sessions" className={buttonClass({ variant: 'outline', className: 'flex-1' })}>Details</Link>
        <Button variant="outline" onClick={onSchedule} className="flex-1">Plan another</Button>
      </div>
    </section>
  );
};

export const YourSkills = () => {
  const { me } = useAppData();
  return (
    <section aria-labelledby="your-skills">
      <Heading id="your-skills" to="/profile?tab=skills" link="Edit">Your skills</Heading>
      <SwapSlip
        className="mt-3"
        stacked
        max={4}
        get={me?.skillsToLearn || []}
        give={me?.skillsToTeach || []}
        getLabel="You want to learn"
        giveLabel="You can teach"
        getHint="Add something you want to learn"
        giveHint="Add something you can teach"
      />
    </section>
  );
};

/** Plain facts, each one a way in. */
export const SoFar = () => {
  const { me, uid, acceptedSwaps, sessionGroups, myRating, levelInfo } = useAppData();
  const completion = calculateProfileCompletion(me);
  const todo = getProfileChecklist(me).find((item) => !item.done);
  const done = sessionGroups.past.filter((s) => s.status === 'completed').length;
  const rows = [
    completion < 100 && ['/profile', 'Finish your profile', `${completion}%`, todo?.label],
    ['/requests?tab=swapping', 'People you’re swapping with', acceptedSwaps.length],
    ['/sessions', 'Sessions done', done],
    [`/student/${uid}`, 'Your reviews', myRating?.count ? `${myRating.average.toFixed(1)} from ${myRating.count}` : 'None yet'],
    ['/achievements', 'Your level', levelInfo.name],
  ].filter(Boolean);
  return (
    <section aria-labelledby="so-far">
      <Heading id="so-far">So far</Heading>
      <ul className="mt-2 border-t border-line">
        {rows.map(([to, label, value, note]) => (
          <li key={to} className="border-b border-line">
            <Link to={to} className="group flex min-h-12 items-center gap-3 py-2.5 text-base">
              <span className="min-w-0 flex-1 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                {label}
                {note && <span className="block text-muted">{note}</span>}
              </span>
              <span className="shrink-0 font-bold tabular-nums">{value}</span>
              <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const Notice = () => {
  const { announcements: [news] } = useAppData();
  if (!news) return null;
  return (
    <aside aria-label="Notice" className="rounded-lg bg-sunk px-5 py-4 text-base [overflow-wrap:anywhere]">
      {news.tone !== 'info' && ANNOUNCEMENT_KINDS[news.tone] && <Pill tone="strong" className="mb-2">{ANNOUNCEMENT_KINDS[news.tone]}</Pill>}
      <p className="text-lg font-bold leading-snug">{news.title}</p>
      {news.body && <p className="mt-1">{news.body}</p>}
      <p className="mt-2 text-muted">{news.authorName}, {timeAgo(news.createdAt)}</p>
    </aside>
  );
};

export const StudyTools = ({ onPlanner, onCircles }) => (
  <section aria-labelledby="study-tools">
    <Heading id="study-tools">Study tools</Heading>
    <div className="mt-3 flex flex-wrap gap-2">
      <Button variant="outline" onClick={onPlanner}>Study Planner</Button>
      <Button variant="outline" onClick={onCircles}>Study Circles</Button>
    </div>
  </section>
);

/** What other students want, next to how many can teach it. Real students only. */
export const Wanted = () => {
  const { peers, me } = useAppData();
  const rows = useMemo(() => {
    const real = peers.filter((p) => !p.isDemo);
    const count = (key) => real.reduce((map, s) => {
      (s[key] || []).forEach((skill) => {
        const k = skill.trim().toLowerCase();
        map.set(k, { name: skill.trim(), n: (map.get(k)?.n || 0) + 1 });
      });
      return map;
    }, new Map());
    const teach = count('skillsToTeach');
    const mine = new Set((me?.skillsToTeach || []).map((s) => s.trim().toLowerCase()));
    return [...count('skillsToLearn')]
      .map(([k, { name, n }]) => ({ name, want: n, teach: teach.get(k)?.n || 0, mine: mine.has(k) }))
      .sort((a, b) => b.want - a.want || Number(b.mine) - Number(a.mine) || a.teach - b.teach)
      .slice(0, 5);
  }, [peers, me]);
  if (rows.length < 3) return null;
  return (
    <section aria-labelledby="wanted">
      <h2 id="wanted" className="text-2xl font-bold">What people here want to learn</h2>
      <table className="mt-2 w-full border-collapse text-base">
        <thead>
          <tr className="border-b border-line text-muted">
            <th scope="col" className="py-2 text-left font-normal">Skill</th>
            <th scope="col" className="w-24 py-2 text-right font-normal">Want it</th>
            <th scope="col" className="w-24 py-2 text-right font-normal">Teach it</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-line">
              <th scope="row" className="py-1 text-left text-lg font-semibold">
                <Link to={`/discover?match=all&wants=${encodeURIComponent(r.name)}`} className="inline-block py-2 hover:underline hover:decoration-2 hover:underline-offset-4">{r.name}</Link>
                {r.mine && <span className="-mt-1.5 block pb-2 text-base font-normal text-give-text sm:ml-2 sm:inline sm:pb-0">You teach this</span>}
              </th>
              <td className="text-right text-lg font-bold tabular-nums">{r.want}</td>
              <td className="text-right text-lg tabular-nums text-muted">{r.teach}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

/** These already sit under "Waiting for you", so Lately leaves them out. */
const NEEDS_ANSWER = new Set(['swap_request', 'session_proposed', 'message']);

export const Lately = () => {
  const navigate = useNavigate();
  const { notifications } = useAppData();
  const news = notifications.filter((n) => !NEEDS_ANSWER.has(n.type)).slice(0, 4);
  if (!news.length) return null;
  return (
    <section aria-labelledby="lately">
      <Heading id="lately" to="/notifications" link="See all">Lately</Heading>
      <div className="-mx-2.5 mt-1">
        {news.map((n) => (
          <NotificationItem key={n.id} notification={n} compact onClick={() => { if (!n.read) markNotificationRead(n.id); navigate(n.link); }} />
        ))}
      </div>
    </section>
  );
};
