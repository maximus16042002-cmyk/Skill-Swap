import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, BookmarkCheck, ArrowUpRight, ArrowLeftRight, CalendarDays } from 'lucide-react';
import Avatar from '../ui/Avatar';
import { SkillChip, ProgressRing, StarRating, Pill } from '../ui/primitives';
import { shortCourse, toMillis } from '../../utils/format';
import { getSkillLevel } from '../../utils/skillCatalog';
import { getLevelInfo } from '../../utils/gamification';
import { collegeLabel } from '../../utils/constants';

const isActiveRecently = (student) => Date.now() - toMillis(student.lastActiveAt) < 24 * 3600000;

export const MatchBadge = ({ score, size = 52 }) => (
  <ProgressRing value={score / 100} size={size} stroke={5} tone={score === 100 ? 'emerald' : 'brand'}>
    <span className="text-center leading-none">
      <span className="block text-sm font-black tabular-nums text-slate-900 dark:text-white">{score}%</span>
      <span className="block text-[8px] font-bold text-slate-400">match</span>
    </span>
  </ProgressRing>
);

/**
 * Discover / recommendation card for a peer student.
 */
const StudentCard = ({ student, saved = false, onToggleSave, layout = 'grid', index = 0 }) => {
  const level = getLevelInfo(student.xp || 0);
  const theyTeach = new Set((student.matchedTheyTeach || []).map((s) => s.toLowerCase()));
  const teaches = [...(student.skillsToTeach || [])].sort((a, b) => Number(theyTeach.has(b.toLowerCase())) - Number(theyTeach.has(a.toLowerCase())));
  const days = student.availability?.days || [];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index, 12) * 0.03 }}
      className={`surface surface-interactive group relative flex overflow-hidden ${student.isTwoWay ? 'border-t-2 border-t-emerald-500/80' : ''} ${layout === 'list' ? 'flex-col gap-4 p-4 sm:flex-row sm:items-center' : 'flex-col p-5'}`}
    >

      <div className={`flex items-start gap-3.5 ${layout === 'list' ? 'sm:w-72 sm:shrink-0' : ''}`}>
        <Link to={`/student/${student.uid}`} aria-label={`View ${student.fullName}'s profile`} className="shrink-0">
          <Avatar name={student.fullName} uid={student.uid} avatarId={student.avatar} size="lg" online={isActiveRecently(student)} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/student/${student.uid}`} className="block truncate text-base font-black text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300">
            {student.fullName}
          </Link>
          <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
            {student.headline || `${shortCourse(student.course)} · ${String(student.year || '').split('(')[0].trim()}`}
          </p>
          {student.email && (
            <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">{collegeLabel(student.email)}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {student.rating?.count ? (
              <StarRating value={student.rating.average} size={12} showValue count={student.rating.count} />
            ) : (
              <span className="text-[11px] font-semibold text-slate-400">New on Skill Swap</span>
            )}
            {student.isDemo ? (
              <Pill tone="slate">Sample profile</Pill>
            ) : (
              <Pill tone="gold">Lv {level.level}</Pill>
            )}
          </div>
        </div>
        {layout === 'grid' && <MatchBadge score={student.matchScore || 0} />}
      </div>

      <div className={`${layout === 'list' ? 'min-w-0 flex-1' : 'mt-4 flex-1'} space-y-3`}>
        {student.isTwoWay && layout === 'grid' && (
          <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <ArrowLeftRight size={12} /> Two-way swap
          </p>
        )}
        <div>
          <p className="mb-1.5 text-[10px] font-black text-slate-400">Teaches</p>
          <div className="flex flex-wrap gap-1.5">
            {teaches.slice(0, 3).map((skill) => (
              <SkillChip key={skill} skill={skill} size="sm" highlight={theyTeach.has(skill.toLowerCase())} level={getSkillLevel(student, skill)} />
            ))}
            {teaches.length > 3 && <span className="chip border-dashed border-slate-300 px-2 py-0.5 text-[11px] text-slate-500 dark:border-white/15">+{teaches.length - 3}</span>}
            {teaches.length === 0 && <span className="text-xs text-slate-400">No skills listed yet</span>}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[10px] font-black text-slate-400">Wants to learn</p>
          <div className="flex flex-wrap gap-1.5">
            {(student.skillsToLearn || []).slice(0, 2).map((skill) => (
              <SkillChip key={skill} skill={skill} size="sm" highlight={(student.matchedICanTeach || []).some((s) => s.toLowerCase() === skill.toLowerCase())} />
            ))}
            {(student.skillsToLearn || []).length > 2 && <span className="chip border-dashed border-slate-300 px-2 py-0.5 text-[11px] text-slate-500 dark:border-white/15">+{(student.skillsToLearn || []).length - 2}</span>}
            {(student.skillsToLearn || []).length === 0 && <span className="text-xs text-slate-400">—</span>}
          </div>
        </div>
      </div>

      <div className={`flex items-center gap-2 ${layout === 'list' ? 'sm:flex-col sm:items-end' : 'mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.06]'}`}>
        {layout === 'list' && <MatchBadge score={student.matchScore || 0} size={48} />}
        {days.length > 0 && layout === 'grid' && (
          <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-[11px] font-semibold text-slate-500">
            <CalendarDays size={13} className="shrink-0" /> {days.map((d) => d.slice(0, 3)).join(' · ')}
          </span>
        )}
        {layout === 'grid' && days.length === 0 && <span className="flex-1" />}
        <div className="flex items-center gap-1.5">
          {onToggleSave && !student.isDemo && (
            <button
              type="button"
              onClick={() => onToggleSave(student)}
              className={`rounded-xl p-2 transition-colors ${saved ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-white'}`}
              aria-label={saved ? `Remove ${student.fullName} from saved` : `Save ${student.fullName}`}
              aria-pressed={saved}
            >
              {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
            </button>
          )}
          <Link
            to={`/student/${student.uid}`}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-600 dark:bg-white dark:text-slate-900 dark:hover:bg-brand-300"
          >
            View profile <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </motion.article>
  );
};

export default StudentCard;
