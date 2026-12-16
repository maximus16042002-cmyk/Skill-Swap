import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Search, SlidersHorizontal, X, Bookmark, RotateCcw, AlertCircle, Users } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SwapCard from '../components/features/SwapCard';
import SwapRequestModal from '../components/features/SwapRequestModal';
import { PageHeader, EmptyState, CardSkeleton } from '../components/ui/primitives';
import { advancedFilterStudents, extractUniqueTeachingSkills } from '../utils/matching';
import { SKILL_CATEGORY_NAMES, categorizeSkill } from '../utils/skillCatalog';
import { WEEK_DAYS, ACADEMIC_YEARS } from '../utils/profile';
import { COURSES, collegeDomain, collegeLabel } from '../utils/constants';
import { createSwapRequest, toggleSavedStudent } from '../services/firestoreService';
import { firstName } from '../utils/format';

// "Smart ranking" is left out of the menu: it read like a second "Best match".
// Old links with ?sort=affinity still work because the filter logic supports it.
const NO_STUDENT = {};

const SORTS = [
  { id: 'best', label: 'Best match' },
  { id: 'rating', label: 'Top rated' },
  { id: 'xp', label: 'Most active' },
  { id: 'newest', label: 'Newest' },
  { id: 'name', label: 'Name A–Z' },
];

const uniqueLearningSkills = (students = []) => {
  const seen = new Map();
  students.forEach((s) => (s.skillsToLearn || []).forEach((skill) => {
    const key = String(skill).trim().toLowerCase();
    if (key && !seen.has(key)) seen.set(key, String(skill).trim());
  }));
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
};

const Select = ({ label, value, onChange, children, id }) => (
  <label className="block" htmlFor={id}>
    <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</span>
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field h-11 py-2 text-sm">
      {children}
    </select>
  </label>
);

const Toggle = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between gap-4 py-1">
    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
    <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 dark:bg-white/15 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
  </label>
);

/** Side sheet on desktop, bottom sheet on phones. */
const FiltersSheet = ({ open, onClose, resultCount, onClearAll, children }) => {
  const closeRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.button
            type="button"
            aria-label="Close filters"
            tabIndex={-1}
            className="absolute inset-0 h-full w-full cursor-default bg-slate-900/45"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="filters-title"
            className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-xl dark:bg-ink-900 md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[420px] md:rounded-none"
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-slate-300 md:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between px-6 pb-2 pt-4 md:pt-6">
              <h2 id="filters-title" className="text-xl font-bold text-slate-900 dark:text-white">Filters</h2>
              <button ref={closeRef} type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-white/10 dark:hover:text-white" aria-label="Close filters">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">{children}</div>
            <div className="flex gap-3 border-t border-slate-100 px-6 py-4 dark:border-white/[0.06]">
              <button type="button" onClick={onClearAll} className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]">
                Clear all
              </button>
              <button type="button" onClick={onClose} className="h-11 flex-1 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-500">
                Show {resultCount} {resultCount === 1 ? 'student' : 'students'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const DiscoverPage = () => {
  const [params, setParams] = useSearchParams();
  const { peers, me, ratings, xpByUid, ready, uid, errors, findRequestWith } = useAppData();
  const { updateLocalProfile } = useAuth();
  const toast = useToast();

  const [showFilters, setShowFilters] = useState(false);
  const [requestFor, setRequestFor] = useState(null);
  const [sending, setSending] = useState(false);

  const counts = useMemo(() => {
    const base = advancedFilterStudents(peers, { currentUserProfile: me });
    return {
      all: base.length,
      canTeach: base.filter((s) => (s.matchedTheyTeach || []).length > 0).length,
      twoWay: base.filter((s) => s.isTwoWay).length,
    };
  }, [peers, me]);

  // Two-way swaps are the point of the app, so they come first, unless there are none yet.
  const defaultTab = counts.twoWay > 0 ? 'two-way' : 'all';

  const q = params.get('q') || '';
  const skill = params.get('skill') || 'All';
  const wants = params.get('wants') || 'All';
  const category = params.get('category') || 'All';
  const course = params.get('course') || 'All';
  const year = params.get('year') || 'All';
  const day = params.get('day') || 'Any';
  const matchType = params.get('match') || defaultTab;
  const sortBy = params.get('sort') || 'best';
  const savedOnly = params.get('saved') === '1';
  const myCollegeOnly = params.get('college') === 'mine';
  const myCollege = collegeDomain(me?.email);

  const setParam = (key, value, fallback) => {
    const next = new URLSearchParams(params);
    if (!value || value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const savedIds = useMemo(() => me?.savedStudents || [], [me?.savedStudents]);
  const teachingSkills = useMemo(() => extractUniqueTeachingSkills(peers), [peers]);
  const learningSkills = useMemo(() => uniqueLearningSkills(peers), [peers]);

  const matched = useMemo(() => advancedFilterStudents(peers, {
    searchQuery: q,
    selectedSkill: skill,
    wantsSkill: wants,
    category,
    categorize: categorizeSkill,
    course,
    year: year === 'All' ? 'All' : year.split(' ')[0],
    day,
    matchType,
    savedOnly,
    savedIds,
    sortBy,
    ratings,
    xpByUid,
    currentUserProfile: me,
  }), [peers, q, skill, wants, category, course, year, day, matchType, savedOnly, savedIds, sortBy, ratings, xpByUid, me]);

  const results = useMemo(
    () => (myCollegeOnly && myCollege ? matched.filter((s) => collegeDomain(s.email) === myCollege) : matched),
    [matched, myCollegeOnly, myCollege],
  );

  const activeFilters = [
    skill !== 'All' && { key: 'skill', label: `Can teach me: ${skill}` },
    wants !== 'All' && { key: 'wants', label: `Wants to learn: ${wants}` },
    category !== 'All' && { key: 'category', label: category },
    course !== 'All' && { key: 'course', label: course.split('(')[0].trim() },
    year !== 'All' && { key: 'year', label: year.split('(')[0].trim() },
    day !== 'Any' && { key: 'day', label: `Free ${day}` },
    savedOnly && { key: 'saved', label: 'Saved only' },
    myCollegeOnly && { key: 'college', label: collegeLabel(myCollege) || 'My college' },
  ].filter(Boolean);

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (params.get('match')) next.set('match', params.get('match'));
    if (q) next.set('q', q);
    setParams(next, { replace: true });
  };
  const resetAll = () => setParams(new URLSearchParams(), { replace: true });

  const onToggleSave = async (student) => {
    const isSaved = savedIds.includes(student.uid);
    const next = isSaved ? savedIds.filter((id) => id !== student.uid) : [...savedIds, student.uid];
    updateLocalProfile({ savedStudents: next });
    try {
      await toggleSavedStudent(uid, student.uid, !isSaved);
      toast.success(isSaved ? 'Removed from saved' : `Saved ${student.fullName}`, { duration: 2200 });
    } catch (err) {
      updateLocalProfile({ savedStudents: savedIds });
      toast.error('Could not update saved students', { description: err.message });
    }
  };

  const relationWith = (otherUid) => {
    const latest = findRequestWith(otherUid);
    if (!latest || latest.status === 'cancelled' || latest.status === 'rejected') return null;
    return { ...latest, direction: latest.senderId === uid ? 'sent' : 'received' };
  };

  const sendRequest = async ({ offeredSkills, requestedSkills, message }) => {
    const student = requestFor;
    if (!student) return;
    setSending(true);
    try {
      await createSwapRequest({
        senderId: uid,
        senderName: me?.fullName,
        receiverId: student.uid,
        receiverName: student.fullName,
        senderSkillsToTeach: me?.skillsToTeach || [],
        senderSkillsToLearn: me?.skillsToLearn || [],
        receiverSkillsToTeach: student.skillsToTeach || [],
        receiverSkillsToLearn: student.skillsToLearn || [],
        message,
        offeredSkills,
        requestedSkills,
        senderCourse: me?.course,
        receiverCourse: student.course,
      });
      setRequestFor(null);
      toast.success(`Request sent to ${student.fullName}`, { description: 'Their reply will show up in Requests.' });
    } catch (err) {
      toast.error('Could not send request', { description: err.message });
    } finally {
      setSending(false);
    }
  };

  const tabs = [
    { id: 'two-way', label: 'Two-way swaps', short: 'Two-way', count: counts.twoWay },
    { id: 'can-teach', label: 'Can teach you', short: 'Can teach', count: counts.canTeach },
    { id: 'all', label: 'Everyone', short: 'Everyone', count: counts.all },
  ];
  const tabLabel = tabs.find((t) => t.id === matchType)?.label || 'Everyone';

  const resultText = () => {
    const n = results.length;
    if (matchType === 'two-way') return `${n} ${n === 1 ? 'student' : 'students'} can swap skills with you`;
    if (matchType === 'can-teach') return `${n} ${n === 1 ? 'student' : 'students'} can teach you something`;
    return `${n} ${n === 1 ? 'student' : 'students'}`;
  };

  const loadError = errors?.students;

  return (
    <div>
      <PageHeader
        title="Discover"
        icon={Compass}
        description="Find students who can teach what you want to learn, and who want to learn what you know."
      />

      <div className="mb-4 flex gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setParam('q', e.target.value, '')}
            placeholder="Search a skill, like Figma or Python"
            className="field h-12 pl-11 text-[15px]"
            aria-label="Search students by name, course or skill"
          />
          {q && (
            <button type="button" onClick={() => setParam('q', '', '')} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white" aria-label="Clear search"><X size={16} /></button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowFilters(true)}
          aria-haspopup="dialog"
          className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition sm:px-4 ${activeFilters.length
            ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-400/40 dark:bg-brand-500/15 dark:text-brand-200'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200'}`}
        >
          <SlidersHorizontal size={16} />
          <span className="hidden sm:inline">Filters</span>
          {activeFilters.length > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-xs text-white">{activeFilters.length}</span>}
        </button>
      </div>

      <div role="tablist" aria-label="Who to show" className="mb-4 flex w-full gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/[0.03] sm:inline-flex sm:w-auto">
        {tabs.map((t) => {
          const active = t.id === matchType;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`${t.label} (${t.count})`}
              onClick={() => setParam('match', t.id, defaultTab)}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition sm:flex-none sm:px-4 sm:text-sm ${active
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06]'}`}
            >
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.label}</span>
              <span className={active ? 'text-white/80' : 'text-slate-500'}>{t.count}</span>
            </button>
          );
        })}
      </div>

      {activeFilters.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {activeFilters.map((f) => (
            <button key={f.key} type="button" onClick={() => setParam(f.key, '', '')} className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[13px] font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-400/30 dark:bg-brand-500/10 dark:text-brand-200" aria-label={`Remove filter ${f.label}`}>
              {f.label} <X size={12} />
            </button>
          ))}
          <button type="button" onClick={clearFilters} className="text-[13px] font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">Clear all</button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200" aria-live="polite">
          {!ready.students ? 'Loading students…' : loadError ? 'Could not load students' : resultText()}
          {q && ready.students && !loadError && <span className="font-normal text-slate-500"> for “{q}”</span>}
        </p>
        <label className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
          <span>Sort:</span>
          <select value={sortBy} onChange={(e) => setParam('sort', e.target.value, 'best')} className="rounded-lg border-0 bg-transparent py-1 pl-1 pr-7 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-brand-500 dark:text-slate-200" aria-label="Sort results">
            {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            {!SORTS.some((s) => s.id === sortBy) && <option value={sortBy}>Smart ranking</option>}
          </select>
        </label>
      </div>

      {!ready.students ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} lines={4} />)}
        </div>
      ) : loadError && peers.length === 0 ? (
        <div className="surface" role="alert">
          <EmptyState
            icon={AlertCircle}
            title="We couldn't load students"
            description="Check your internet connection and try again."
            action={<button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-500">Try again</button>}
          />
        </div>
      ) : results.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={savedOnly ? Bookmark : matchType === 'all' ? Search : Users}
            title={savedOnly ? 'No saved students yet' : activeFilters.length || q ? 'No one matches these filters yet' : `No ${tabLabel.toLowerCase()} yet`}
            description={savedOnly
              ? 'Tap the bookmark on any card to save someone for later.'
              : matchType !== 'all'
                ? 'Add more skills to your profile, or look in the Everyone tab.'
                : 'Try removing a filter or searching for a different skill.'}
            action={(
              <div className="flex flex-wrap justify-center gap-2">
                {(activeFilters.length > 0 || q) && (
                  <button type="button" onClick={resetAll} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-500"><RotateCcw size={14} /> Clear filters</button>
                )}
                {matchType !== 'all' && (
                  <button type="button" onClick={() => setParam('match', 'all', defaultTab)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200">See everyone</button>
                )}
              </div>
            )}
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {results.map((s, i) => (
              <SwapCard
                key={s.uid}
                student={s}
                index={i}
                saved={savedIds.includes(s.uid)}
                onToggleSave={onToggleSave}
                onRequest={setRequestFor}
                relation={relationWith(s.uid)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <FiltersSheet open={showFilters} onClose={() => setShowFilters(false)} resultCount={results.length} onClearAll={clearFilters}>
        <Select id="f-skill" label="They can teach me" value={skill} onChange={(v) => setParam('skill', v, 'All')}>
          <option value="All">Any skill</option>
          {teachingSkills.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select id="f-wants" label="They want to learn" value={wants} onChange={(v) => setParam('wants', v, 'All')}>
          <option value="All">Any skill</option>
          {learningSkills.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select id="f-category" label="Skill category" value={category} onChange={(v) => setParam('category', v, 'All')}>
          <option value="All">All categories</option>
          {SKILL_CATEGORY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <div className="grid gap-5 sm:grid-cols-2">
          <Select id="f-course" label="Course" value={course} onChange={(v) => setParam('course', v, 'All')}>
            <option value="All">Any course</option>
            {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select id="f-year" label="Year" value={year} onChange={(v) => setParam('year', v, 'All')}>
            <option value="All">Any year</option>
            {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Free on</legend>
          <div className="flex flex-wrap gap-2">
            {WEEK_DAYS.map((d) => {
              const on = day === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setParam('day', on ? '' : d, 'Any')}
                  className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition ${on
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.06]'}`}
                >
                  {d.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
          {myCollege && <Toggle label={`Only ${collegeLabel(myCollege) || 'my college'}`} checked={myCollegeOnly} onChange={(v) => setParam('college', v ? 'mine' : '', '')} />}
          <Toggle label={`Only saved students${savedIds.length ? ` (${savedIds.length})` : ''}`} checked={savedOnly} onChange={(v) => setParam('saved', v ? '1' : '', '')} />
        </div>
      </FiltersSheet>

      <SwapRequestModal
        open={Boolean(requestFor)}
        onClose={() => setRequestFor(null)}
        title={requestFor ? `Request a swap with ${firstName(requestFor.fullName)}` : ''}
        me={{ ...me, uid }}
        student={requestFor || NO_STUDENT}
        submitting={sending}
        onSubmit={sendRequest}
      />
    </div>
  );
};

export default DiscoverPage;
