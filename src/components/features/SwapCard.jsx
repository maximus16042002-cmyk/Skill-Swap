import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, BookmarkCheck, ArrowLeftRight, CalendarDays, Star, Check, MessageCircle, Lock } from 'lucide-react';
import Avatar from '../ui/Avatar';
import { shortCourse, toMillis } from '../../utils/format';

const isActiveRecently = (student) => Date.now() - toMillis(student.lastActiveAt) < 24 * 3600000;

const lower = (list = []) => new Set(list.map((s) => String(s).toLowerCase()));

// Puts matched skills first so the overlap is the first thing you read.
const matchedFirst = (skills = [], matched) =>
  [...skills].sort((a, b) => Number(matched.has(b.toLowerCase())) - Number(matched.has(a.toLowerCase())));

const SkillRow = ({ label, skills, matched, max = 3 }) => (
  <div>
    <p className="mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    <div className="flex flex-wrap gap-1.5">
      {skills.slice(0, max).map((skill) => {
        const hit = matched.has(skill.toLowerCase());
        return (
          <span
            key={skill}
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${hit
              ? 'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-400/30 dark:bg-brand-500/15 dark:text-brand-200'
              : 'border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300'}`}
          >
            {skill}
          </span>
        );
      })}
      {skills.length > max && (
        <span className="rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-500 dark:border-white/15">+{skills.length - max}</span>
      )}
      {skills.length === 0 && <span className="text-xs text-slate-500">Nothing listed yet</span>}
    </div>
  </div>
);

const RequestAction = ({ student, relation, onRequest }) => {
  const base = 'inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition';
  if (student.isDemo) {
    return (
      <span className={`${base} cursor-default bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400`} title="Sample profiles can't receive requests">
        <Lock size={14} /> Sample profile
      </span>
    );
  }
  if (relation?.status === 'accepted') {
    return (
      <Link to={`/messages/${relation.id}`} className={`${base} bg-emerald-600 text-white hover:bg-emerald-500`}>
        <MessageCircle size={15} /> Message
      </Link>
    );
  }
  if (relation?.status === 'pending' && relation.direction === 'sent') {
    return (
      <span className={`${base} cursor-default bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300`}>
        <Check size={15} /> Request sent
      </span>
    );
  }
  if (relation?.status === 'pending' && relation.direction === 'received') {
    return (
      <Link to="/requests" className={`${base} bg-amber-500 text-white hover:bg-amber-400`}>
        Respond to request
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => onRequest(student)} className={`${base} bg-brand-600 text-white hover:bg-brand-500`}>
      Request swap
    </button>
  );
};

/**
 * Discover result card. Written from the viewer's side: what this person can
 * teach you and what you can teach them, with "Request swap" as the main action.
 */
const SwapCard = ({ student, saved = false, onToggleSave, onRequest, relation = null, index = 0 }) => {
  const theyTeachMe = lower(student.matchedTheyTeach);
  const iTeachThem = lower(student.matchedICanTeach);
  const days = student.availability?.days || [];
  const score = student.matchScore || 0;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index, 12) * 0.03 }}
      className="surface flex flex-col gap-4 p-5"
    >
      <div className="flex items-center gap-3">
        <Link to={`/student/${student.uid}`} aria-label={`View ${student.fullName}'s profile`} className="shrink-0">
          <Avatar name={student.fullName} uid={student.uid} avatarId={student.avatar} size="md" online={isActiveRecently(student)} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/student/${student.uid}`} className="block truncate text-base font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300">
            {student.fullName}
          </Link>
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">
            {student.headline || `${shortCourse(student.course)} · ${String(student.year || '').split('(')[0].trim()}`}
          </p>
        </div>
        {score > 0 && (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            {score}% match
          </span>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
        {student.isTwoWay && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
            <ArrowLeftRight size={14} /> Two-way swap
          </p>
        )}
        <SkillRow
          label={theyTeachMe.size ? 'They can teach you' : 'Teaches'}
          skills={matchedFirst(student.skillsToTeach, theyTeachMe)}
          matched={theyTeachMe}
        />
        <SkillRow
          label={iTeachThem.size ? 'You can teach them' : 'Wants to learn'}
          skills={matchedFirst(student.skillsToLearn, iTeachThem)}
          matched={iTeachThem}
          max={2}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
        {student.rating?.count ? (
          <span className="flex items-center gap-1">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            {Number(student.rating.average).toFixed(1)} ({student.rating.count} {student.rating.count === 1 ? 'review' : 'reviews'})
          </span>
        ) : (
          <span>New member</span>
        )}
        {days.length > 0 && (
          <>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="flex items-center gap-1"><CalendarDays size={14} /> Free {days.map((d) => d.slice(0, 3)).join(', ')}</span>
          </>
        )}
      </div>

      <div className="mt-auto flex items-center gap-2">
        <RequestAction student={student} relation={relation} onRequest={onRequest} />
        <Link
          to={`/student/${student.uid}`}
          className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
        >
          Profile
        </Link>
        {onToggleSave && !student.isDemo && (
          <button
            type="button"
            onClick={() => onToggleSave(student)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${saved
              ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300'
              : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:border-white/10 dark:hover:bg-white/[0.06] dark:hover:text-white'}`}
            aria-label={saved ? `Remove ${student.fullName} from saved` : `Save ${student.fullName}`}
            aria-pressed={saved}
          >
            {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
          </button>
        )}
      </div>
    </motion.article>
  );
};

export default SwapCard;
