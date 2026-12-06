import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Compass, Search, LayoutGrid, List, SlidersHorizontal, X, Bookmark, ArrowLeftRight, Users, RotateCcw, School } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StudentCard from '../components/features/StudentCard';
import { PageHeader, Tabs, EmptyState, CardSkeleton } from '../components/ui/primitives';
import { getIcon } from '../components/ui/iconRegistry';
import { advancedFilterStudents, extractUniqueTeachingSkills } from '../utils/matching';
import { SKILL_CATALOG, SKILL_CATEGORY_NAMES, categorizeSkill } from '../utils/skillCatalog';
import { WEEK_DAYS, ACADEMIC_YEARS } from '../utils/profile';
import { COURSES, collegeDomain, collegeLabel } from '../utils/constants';
import { toggleSavedStudent } from '../services/firestoreService';
import { readPreference, writePreference } from '../utils/preferences';

const SORTS = [
  { id: 'best', label: 'Best match' },
  { id: 'affinity', label: 'Smart ranking' },
  { id: 'rating', label: 'Top rated' },
  { id: 'xp', label: 'Most active (XP)' },
  { id: 'newest', label: 'Newest' },
  { id: 'name', label: 'Name A–Z' },
];

const Select = ({ label, value, onChange, children }) => (
  <label className="block">
    <span className="field-label">{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="field py-2">
      {children}
    </select>
  </label>
);

const DiscoverPage = () => {
  const [params, setParams] = useSearchParams();
  const { peers, me, ratings, xpByUid, ready, uid } = useAppData();
  const { updateLocalProfile } = useAuth();
  const toast = useToast();

  const [layout, setLayout] = useState(() => readPreference('discoverLayout', 'grid'));
  const [showFilters, setShowFilters] = useState(false);

  const q = params.get('q') || '';
  const skill = params.get('skill') || 'All';
  const category = params.get('category') || 'All';
  const course = params.get('course') || 'All';
  const year = params.get('year') || 'All';
  const day = params.get('day') || 'Any';
  const matchType = params.get('match') || 'all';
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

  const savedIds = me?.savedStudents || [];
  const teachingSkills = useMemo(() => extractUniqueTeachingSkills(peers), [peers]);

  const matched = useMemo(() => advancedFilterStudents(peers, {
    searchQuery: q,
    selectedSkill: skill,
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
  }), [peers, q, skill, category, course, year, day, matchType, savedOnly, savedIds, sortBy, ratings, xpByUid, me]);

  const results = useMemo(
    () => (myCollegeOnly && myCollege ? matched.filter((s) => collegeDomain(s.email) === myCollege) : matched),
    [matched, myCollegeOnly, myCollege],
  );

  const counts = useMemo(() => {
    const base = advancedFilterStudents(peers, { currentUserProfile: me });
    return {
      all: base.length,
      any: base.filter((s) => s.matchScore > 0).length,
      twoWay: base.filter((s) => s.isTwoWay).length,
    };
  }, [peers, me]);

  const activeFilters = [
    skill !== 'All' && { key: 'skill', label: `Teaches ${skill}` },
    category !== 'All' && { key: 'category', label: category },
    course !== 'All' && { key: 'course', label: course.split('(')[0].trim() },
    year !== 'All' && { key: 'year', label: year.split('(')[0].trim() },
    day !== 'Any' && { key: 'day', label: `Free ${day}` },
    savedOnly && { key: 'saved', label: 'Saved' },
    myCollegeOnly && { key: 'college', label: collegeLabel(myCollege) || 'My college' },
  ].filter(Boolean);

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

  const changeLayout = (l) => {
    setLayout(l);
    writePreference('discoverLayout', l);
  };

  return (
    <div>
      <PageHeader
        title="Discover"
        icon={Compass}
        description="Find students who teach what you want to learn and want what you can teach."
        actions={(
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/[0.03]">
            {[{ id: 'grid', icon: LayoutGrid }, { id: 'list', icon: List }].map((l) => (
              <button key={l.id} type="button" onClick={() => changeLayout(l.id)} aria-label={`${l.id} view`} aria-pressed={layout === l.id} className={`rounded-lg p-2 transition ${layout === l.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'}`}>
                <l.icon size={16} />
              </button>
            ))}
          </div>
        )}
      />

      <div className="surface sticky top-[4.5rem] z-10 mb-5 p-3 backdrop-blur-xl sm:p-4">
        <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center">
          <div className="relative flex-1 min-w-0">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setParam('q', e.target.value, '')}
              placeholder="Search names, courses or skills…"
              className="field h-11 pl-11"
              aria-label="Search students"
            />
            {q && (
              <button type="button" onClick={() => setParam('q', '', '')} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700" aria-label="Clear search"><X size={16} /></button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              size="sm"
              layoutId="discover-match"
              value={matchType}
              onChange={(v) => setParam('match', v, 'all')}
              tabs={[
                { id: 'all', label: 'Everyone', count: counts.all },
                { id: 'any-match', label: 'Matches', count: counts.any },
                { id: 'two-way', label: 'Two-way', icon: ArrowLeftRight, count: counts.twoWay },
              ]}
            />
            <select value={sortBy} onChange={(e) => setParam('sort', e.target.value, 'best')} className="field h-9 w-auto py-1.5 text-xs font-bold" aria-label="Sort results">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setParam('saved', savedOnly ? '' : '1', '')}
              aria-pressed={savedOnly}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${savedOnly ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}
            >
              <Bookmark size={14} /> Saved {savedIds.length > 0 && `(${savedIds.length})`}
            </button>
            {myCollege && (
              <button
                type="button"
                onClick={() => setParam('college', myCollegeOnly ? '' : 'mine', '')}
                aria-pressed={myCollegeOnly}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${myCollegeOnly ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-400/40 dark:bg-brand-500/15 dark:text-brand-200' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}
              >
                <School size={14} /> My college
              </button>
            )}
            <button type="button" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${showFilters || activeFilters.length ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-400/40 dark:bg-brand-500/15 dark:text-brand-200' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>
              <SlidersHorizontal size={14} /> Filters {activeFilters.length > 0 && `· ${activeFilters.length}`}
            </button>
          </div>
        </div>

        <div className="mask-fade-x -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5 no-scrollbar">
          {['All', ...SKILL_CATEGORY_NAMES].map((c) => {
            const Icon = c === 'All' ? Users : getIcon(SKILL_CATALOG[c].icon);
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setParam('category', c, 'All')}
                className={`chip shrink-0 ${active ? 'border-transparent bg-brand-600 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300'}`}
              >
                <Icon size={13} /> {c}
              </button>
            );
          })}
        </div>

        {showFilters && (
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-white/[0.06]">
            <Select label="Teaches" value={skill} onChange={(v) => setParam('skill', v, 'All')}>
              <option value="All">All Skills</option>
              {teachingSkills.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Select label="Course" value={course} onChange={(v) => setParam('course', v, 'All')}>
              <option value="All">All courses</option>
              {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="Year" value={year} onChange={(v) => setParam('year', v, 'All')}>
              <option value="All">Any year</option>
              {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
            <Select label="Available on" value={day} onChange={(v) => setParam('day', v, 'Any')}>
              <option value="Any">Any day</option>
              {WEEK_DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
          {ready.students ? `${results.length} student${results.length === 1 ? '' : 's'}` : 'Loading students…'}
          {q && <span className="font-semibold text-slate-400"> for “{q}”</span>}
        </p>
        {activeFilters.map((f) => (
          <button key={f.key} type="button" onClick={() => setParam(f.key, '', '')} className="chip border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 dark:border-brand-400/30 dark:bg-brand-500/10 dark:text-brand-200">
            {f.label} <X size={12} />
          </button>
        ))}
        {(activeFilters.length > 0 || q || matchType !== 'all') && (
          <button type="button" onClick={resetAll} className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white"><RotateCcw size={12} /> Reset</button>
        )}
      </div>

      {!ready.students ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} lines={4} />)}
        </div>
      ) : results.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={savedOnly ? Bookmark : Search}
            title={savedOnly ? 'No saved students yet' : 'No matching students found.'}
            description={savedOnly ? 'Tap the bookmark on any student card to save them for later.' : 'Try a different skill, clear a filter, or broaden to everyone on campus.'}
            action={<button type="button" onClick={resetAll} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">Reset filters</button>}
          />
        </div>
      ) : (
        <div className={layout === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
          <AnimatePresence>
            {results.map((s, i) => (
              <StudentCard key={s.uid} student={s} index={i} layout={layout} saved={savedIds.includes(s.uid)} onToggleSave={onToggleSave} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default DiscoverPage;
