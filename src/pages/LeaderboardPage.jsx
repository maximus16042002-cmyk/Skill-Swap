import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, Crown, Medal, Search, Star, TrendingUp, Info } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import Avatar from '../components/ui/Avatar';
import { PageHeader, Pill, StarRating, EmptyState, CardSkeleton } from '../components/ui/primitives';
import { rankStudents } from '../utils/gamification';
import { MCC_COURSES } from '../utils/constants';
import { shortCourse } from '../utils/format';

const PODIUM = [
  { place: 2, height: 'h-28', ring: 'from-slate-200 to-slate-400', icon: Medal, label: '2nd' },
  { place: 1, height: 'h-36', ring: 'from-yellow-300 via-amber-400 to-orange-500', icon: Crown, label: '1st' },
  { place: 3, height: 'h-20', ring: 'from-amber-600 to-orange-800', icon: Medal, label: '3rd' },
];

const LeaderboardPage = () => {
  const { students, reviews, uid, ready } = useAppData();
  const [course, setCourse] = useState('All');
  const [query, setQuery] = useState('');

  const ranked = useMemo(() => {
    const pool = course === 'All' ? students : students.filter((s) => s.course === course);
    return rankStudents(pool, reviews);
  }, [students, reviews, course]);

  const visible = ranked.filter((s) => !query.trim() || s.fullName.toLowerCase().includes(query.trim().toLowerCase()));
  const me = ranked.find((s) => s.uid === uid);
  const ahead = me && me.rank > 1 ? ranked[me.rank - 2] : null;
  const maxXp = Math.max(1, ...ranked.map((s) => s.xp));
  const top3 = ranked.slice(0, 3);

  return (
    <div>
      <PageHeader
        eyebrow="Community"
        title="Leaderboard"
        icon={Trophy}
        description="Ranked by XP earned from complete profiles, skills shared and verified peer reviews."
        actions={(
          <select value={course} onChange={(e) => setCourse(e.target.value)} className="field h-10 w-auto py-2 text-sm font-semibold" aria-label="Filter by course">
            <option value="All">All courses</option>
            {MCC_COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
      />

      {!ready.students || !ready.reviews ? (
        <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div>
      ) : ranked.length === 0 ? (
        <div className="surface"><EmptyState icon={Trophy} title="No students in this course yet" /></div>
      ) : (
        <>
          {/* Podium */}
          {top3.length === 3 && !query && (
            <div className="surface relative mb-6 overflow-hidden px-4 pb-0 pt-8 sm:px-10">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-amber-400/10 via-transparent to-transparent" />
              <div className="relative mx-auto grid max-w-2xl grid-cols-3 items-end gap-3 sm:gap-6">
                {PODIUM.map((p, i) => {
                  const s = top3[p.place - 1];
                  const Icon = p.icon;
                  return (
                    <motion.div key={s.uid} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 * i, type: 'spring', stiffness: 200, damping: 20 }} className="flex flex-col items-center">
                      <Link to={`/student/${s.uid}`} className="group flex flex-col items-center text-center">
                        <Icon size={p.place === 1 ? 28 : 20} className={p.place === 1 ? 'mb-1 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.7)]' : 'mb-1 text-slate-400'} />
                        <span className={`rounded-[1.4rem] bg-gradient-to-br p-1 ${p.ring}`}>
                          <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size={p.place === 1 ? 'xl' : 'lg'} />
                        </span>
                        <p className="mt-2 max-w-full truncate text-sm font-black text-slate-900 group-hover:text-brand-600 dark:text-white">{s.fullName.split(' ')[0]}</p>
                        <p className="text-xs font-bold tabular-nums text-amber-600 dark:text-amber-300">{s.xp} XP</p>
                      </Link>
                      <div className={`mt-3 flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b pt-3 ${p.height} ${p.place === 1 ? 'from-amber-400/30 to-amber-400/5' : 'from-slate-300/40 to-slate-300/5 dark:from-white/10 dark:to-white/[0.02]'}`}>
                        <span className="text-2xl font-black text-slate-900/60 dark:text-white/60">{p.place}</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Your standing */}
          {me && (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-violet-50 p-4 dark:border-brand-400/20 dark:from-brand-500/10 dark:to-violet-500/10 sm:flex-row sm:items-center">
              <span className="text-3xl font-black tabular-nums text-brand-700 dark:text-brand-300">#{me.rank}</span>
              <div className="flex-1">
                <p className="text-sm font-black text-slate-900 dark:text-white">Your standing{course !== 'All' ? ` in ${shortCourse(course)}` : ''}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {ahead ? `${ahead.xp - me.xp + 1} XP to overtake ${ahead.fullName.split(' ')[0]}` : 'You\'re at the top — legend! 👑'} · {me.levelInfo.name}
                </p>
              </div>
              <Link to="/achievements" className="inline-flex items-center gap-1.5 self-start rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-500 sm:self-auto"><TrendingUp size={14} /> How to earn XP</Link>
            </div>
          )}

          <div className="surface overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-100 p-3 dark:border-white/[0.06]">
              <div className="relative flex-1">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a student" className="field h-9 pl-9 text-sm" aria-label="Search leaderboard" />
              </div>
              <span className="hidden items-center gap-1 text-xs text-slate-400 sm:flex"><Info size={13} /> {ranked.length} ranked</span>
            </div>
            <ol>
              {visible.map((s, i) => {
                const isMe = s.uid === uid;
                return (
                  <motion.li key={s.uid} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 15) * 0.02 }}>
                    <Link
                      to={`/student/${s.uid}`}
                      className={`flex items-center gap-3 border-b border-slate-100 px-4 py-3 transition last:border-0 dark:border-white/[0.04] sm:gap-4 ${isMe ? 'bg-brand-50/70 dark:bg-brand-500/[0.08]' : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'}`}
                    >
                      <span className={`w-8 text-center text-sm font-black tabular-nums ${s.rank <= 3 ? 'text-amber-500' : 'text-slate-400'}`}>{s.rank}</span>
                      <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 truncate text-sm font-bold text-slate-900 dark:text-white">
                          {s.fullName} {isMe && <Pill tone="brand">You</Pill>} {s.isDemo && <Pill>Sample</Pill>}
                        </p>
                        <p className="truncate text-xs text-slate-500">{shortCourse(s.course)} · Lv {s.levelInfo.level} {s.levelInfo.name}</p>
                      </div>
                      <div className="hidden w-32 sm:block">
                        {s.rating ? <StarRating value={s.rating.average} size={12} count={s.rating.count} /> : <span className="flex items-center gap-1 text-xs text-slate-400"><Star size={12} /> —</span>}
                      </div>
                      <div className="w-24 text-right sm:w-40">
                        <p className="text-sm font-black tabular-nums text-slate-900 dark:text-white">{s.xp} <span className="text-[10px] text-slate-400">XP</span></p>
                        <div className="mt-1 hidden h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06] sm:block">
                          <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-500" style={{ width: `${(s.xp / maxXp) * 100}%` }} />
                        </div>
                      </div>
                    </Link>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </>
      )}
    </div>
  );
};

export default LeaderboardPage;
