import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import Avatar from '../components/ui/Avatar';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import { buttonClass } from '../components/common/buttonStyles';
import { PageHeader, Pill, ProgressBar, EmptyState, Skeleton } from '../components/ui/primitives';
import { rankStudents } from '../utils/gamification';
import { COURSES } from '../utils/constants';
import { firstName, ordinal, shortCourse } from '../utils/format';

const Row = ({ student: s, isMe, mostXp }) => {
  const top = s.rank <= 3;
  return (
    <li className="border-b border-line">
      <Link
        to={`/student/${s.uid}`}
        className={`group grid grid-cols-[2rem_auto_minmax(0,1fr)_auto] items-center gap-x-3 -outline-offset-2 sm:grid-cols-[3.25rem_auto_minmax(0,1fr)_auto] sm:gap-x-5 md:grid-cols-[3.25rem_auto_minmax(0,1fr)_6rem_15rem] ${top ? 'py-5' : 'py-3'}`}
      >
        <span className={`font-bold leading-none tabular-nums ${top ? 'text-[2rem] sm:text-5xl' : 'text-lg text-muted'}`}>{s.rank}</span>
        <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size={top ? 'lg' : 'md'} />
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className={`font-bold leading-tight decoration-2 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline ${top ? 'text-xl sm:text-2xl' : 'text-lg'}`}>{s.fullName}</span>
            {isMe && <Pill tone="strong">You</Pill>}
            {s.isDemo && <Pill>Sample</Pill>}
          </span>
          <span className="mt-0.5 block text-base leading-snug text-muted">{[shortCourse(s.course), s.levelInfo.name].filter(Boolean).join(', ')}</span>
        </span>
        <span className="hidden items-center gap-1.5 text-base md:flex">
          {s.rating && <><Star size={18} className="fill-ink" aria-label="Rated" /> <span className="font-semibold tabular-nums">{s.rating.average.toFixed(1)}</span></>}
        </span>
        <span className="flex items-center justify-end gap-4">
          <span className={`whitespace-nowrap font-bold tabular-nums md:w-20 md:text-right ${top ? 'text-xl' : 'text-lg'}`}>{s.xp} <span className="text-base font-medium">XP</span></span>
          <ProgressBar value={s.xp / mostXp} className="hidden min-w-0 flex-1 md:block" />
        </span>
      </Link>
    </li>
  );
};

const LeaderboardPage = () => {
  const { students, reviews, uid, ready } = useAppData();
  const [course, setCourse] = useState('');
  const [query, setQuery] = useState('');

  const ranked = useMemo(
    () => rankStudents(course ? students.filter((s) => s.course === course) : students, reviews),
    [students, reviews, course],
  );
  const wanted = query.trim().toLowerCase();
  const visible = ranked.filter((s) => (s.fullName || '').toLowerCase().includes(wanted));
  const me = ranked.find((s) => s.uid === uid);
  const ahead = me && me.rank > 1 ? ranked[me.rank - 2] : null;
  const mostXp = Math.max(1, ranked[0]?.xp || 0);

  return (
    <div>
      <PageHeader
        title="Leaderboard"
        description="Ranked by XP from profiles, skills and reviews of completed sessions."
        actions={<Link to="/achievements" className={buttonClass({ variant: 'outline', size: 'lg' })}>How to earn XP</Link>}
      />

      {!ready.students || !ready.reviews ? (
        <div className="space-y-5 border-t border-line pt-6">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}
        </div>
      ) : (
        <>
          {me && (
            <p className="text-xl leading-snug sm:text-2xl">
              <strong className="font-bold">You’re {ordinal(me.rank)} of {ranked.length}{course ? ` in ${shortCourse(course)}` : ''}.</strong>{' '}
              <span className="text-muted">{ahead ? `${ahead.xp - me.xp + 1} more XP and you pass ${firstName(ahead.fullName)}.` : 'Nobody is ahead of you.'}</span>
            </p>
          )}

          <div className="mt-7 grid gap-4 sm:grid-cols-[minmax(0,22rem)_minmax(0,20rem)]">
            <Input id="find-student" type="search" label="Find a student" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type a name" autoComplete="off" />
            <Select id="rank-course" label="Course" value={course} onChange={(e) => setCourse(e.target.value)} options={[['', 'All courses'], ...COURSES]} />
          </div>

          {visible.length > 0 ? (
            <ol className="mt-7 border-t border-line">
              {visible.map((s) => <Row key={s.uid} student={s} isMe={s.uid === uid} mostXp={mostXp} />)}
            </ol>
          ) : (
            <EmptyState
              title={wanted ? 'Nobody here by that name' : 'No students in this course yet'}
              action={<Button variant="outline" onClick={() => { setQuery(''); setCourse(''); }}>Show everyone</Button>}
            />
          )}
        </>
      )}
    </div>
  );
};

export default LeaderboardPage;
