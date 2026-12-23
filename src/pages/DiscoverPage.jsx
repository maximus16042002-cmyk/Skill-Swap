import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import { buttonClass } from '../components/common/buttonStyles';
import SwapAction from '../components/features/SwapAction';
import { useSwapRequest } from '../components/features/useSwapRequest';
import MatchRow, { MatchRowSkeleton } from '../components/swap/MatchRow';
import SwapSlip from '../components/swap/SwapSlip';
import Modal from '../components/ui/Modal';
import { PageHeader, EmptyState, Switch, Tabs } from '../components/ui/primitives';
import { advancedFilterStudents, extractUniqueTeachingSkills, getSharedDays } from '../utils/matching';
import { SKILL_CATEGORY_NAMES, categorizeSkill } from '../utils/skillCatalog';
import { WEEK_DAYS, ACADEMIC_YEARS } from '../utils/profile';
import { COURSES, collegeDomain, collegeLabel } from '../utils/constants';
import { toggleSavedStudent } from '../services/firestoreService';

// "Smart ranking" is left out of the menu: it read like a second "Best match".
// Old links with ?sort=affinity still work because the filter logic supports it.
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
    <span className="field-label">{label}</span>
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field cursor-pointer">
      {children}
    </select>
  </label>
);

const DayPicker = ({ value, onChange }) => (
  <fieldset>
    <legend className="field-label">Free on</legend>
    <div className="flex flex-wrap gap-1.5">
      {WEEK_DAYS.map((d) => {
        const on = value === d;
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? '' : d)}
            className={`min-h-11 min-w-[3.25rem] rounded-lg border px-2.5 text-base font-medium transition-colors ${on ? 'border-ink bg-ink text-page' : 'border-edge hover:border-ink'}`}
          >
            {d.slice(0, 3)}<span className="sr-only">{d.slice(3)}</span>
          </button>
        );
      })}
    </div>
  </fieldset>
);

const DiscoverPage = () => {
  const [params, setParams] = useSearchParams();
  const { peers, me, ratings, xpByUid, ready, uid, errors, findRequestWith, acceptedSwaps } = useAppData();
  const { updateLocalProfile } = useAuth();
  const toast = useToast();

  const [showFilters, setShowFilters] = useState(false);
  const { ask, dialog } = useSwapRequest();

  const counts = useMemo(() => {
    const base = advancedFilterStudents(peers, { currentUserProfile: me });
    return {
      all: base.length,
      canTeach: base.filter((s) => (s.matchedTheyTeach || []).length > 0).length,
      twoWay: base.filter((s) => s.isTwoWay).length,
    };
  }, [peers, me]);

  // Two-way swaps are the point of the app, so they come first, unless there are none yet.
  // That isn't known until everyone has loaded, so no tab is marked before then.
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

  const filters = useMemo(() => ({
    searchQuery: q,
    selectedSkill: skill,
    wantsSkill: wants,
    category,
    categorize: categorizeSkill,
    course,
    year: year === 'All' ? 'All' : year.split(' ')[0],
    day,
    savedOnly,
    savedIds,
    sortBy,
    ratings,
    xpByUid,
    currentUserProfile: me,
  }), [q, skill, wants, category, course, year, day, savedOnly, savedIds, sortBy, ratings, xpByUid, me]);

  const [results, oneWay] = useMemo(() => {
    const find = (type) => advancedFilterStudents(peers, { ...filters, matchType: type })
      .filter((s) => !myCollegeOnly || !myCollege || collegeDomain(s.email) === myCollege);
    let list = find(matchType);
    // The page is for finding someone new, so people you already swap with go last.
    if (sortBy === 'best') {
      const swapping = new Set(acceptedSwaps.map((r) => (r.senderId === uid ? r.receiverId : r.senderId)));
      list = [...list.filter((s) => !swapping.has(s.uid)), ...list.filter((s) => swapping.has(s.uid))];
    }
    // A short two-way list is followed by people who fit in one direction.
    const almost = matchType === 'two-way' && list.length < 5
      ? find('all').filter((s) => !s.isTwoWay && (s.matchedTheyTeach?.length || s.matchedICanTeach?.length)).slice(0, 4)
      : [];
    return [list, almost];
  }, [peers, filters, matchType, myCollegeOnly, myCollege, sortBy, acceptedSwaps, uid]);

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

  const tabs = [
    { id: 'two-way', label: 'Two-way swaps', short: 'Two-way', count: ready.students ? counts.twoWay : undefined },
    { id: 'can-teach', label: 'Can teach you', short: 'Can teach', count: ready.students ? counts.canTeach : undefined },
    { id: 'all', label: 'Everyone', short: 'Everyone', count: ready.students ? counts.all : undefined },
  ];
  const resultText = () => {
    const n = results.length;
    if (matchType === 'two-way') return `${n} ${n === 1 ? 'student' : 'students'} can swap skills with you`;
    if (matchType === 'can-teach') return `${n} ${n === 1 ? 'student' : 'students'} can teach you something`;
    return `${n} ${n === 1 ? 'student' : 'students'}`;
  };

  const loadError = errors?.students;
  const filtered = activeFilters.length > 0 || Boolean(q);

  const emptyCopy = () => {
    if (savedOnly) return ['Nobody saved yet', 'Press Save on anyone’s row to keep them here.'];
    if (filtered) return ['Nobody matches that', 'Try removing a filter, or search for a different skill.'];
    if (matchType === 'two-way') return ['No two-way swaps yet', 'Nobody here teaches what you want and wants what you teach. Add another skill to your profile, or look through everyone.'];
    if (matchType === 'can-teach') return ['Nobody teaches that yet', 'Add another skill you’d like to learn, or look through everyone.'];
    return ['Nobody here yet', 'Students show up here as soon as they join.'];
  };

  const skillArea = (id) => (
    <Select id={id} label="Skill area" value={category} onChange={(v) => setParam('category', v, 'All')}>
      <option value="All">Any area</option>
      {SKILL_CATEGORY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
    </Select>
  );
  const row = (s, heading) => {
    const relation = relationWith(s.uid);
    return (
      <MatchRow
        key={s.uid}
        student={s}
        href={`/student/${s.uid}`}
        heading={heading}
        sharedDays={getSharedDays(me, s)}
        otherCollege={myCollege && collegeDomain(s.email) !== myCollege ? collegeLabel(s.email) : ''}
        joined={relation?.status === 'accepted'}
        action={<SwapAction student={s} relation={relation} saved={savedIds.includes(s.uid)} onToggleSave={onToggleSave} onRequest={ask} />}
      />
    );
  };
  const myCollegeSwitch = (id) => myCollege && (
    <Switch id={id} label={`Only ${collegeLabel(myCollege) || 'my college'}`} checked={myCollegeOnly} onChange={(v) => setParam('college', v ? 'mine' : '', '')} />
  );

  return (
    <div>
      <PageHeader title="Find someone to swap with" />

      <div className="flex gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <Search size={22} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            enterKeyHint="search"
            value={q}
            onChange={(e) => setParam('q', e.target.value, '')}
            placeholder="Skill, name or course"
            className="field h-14 pl-12 pr-12 text-lg [&::-webkit-search-cancel-button]:hidden"
            aria-label="Search students by skill, name or course"
          />
          {q && (
            <button type="button" onClick={() => setParam('q', '', '')} className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:text-ink" aria-label="Clear search">
              <X size={20} />
            </button>
          )}
        </div>
        <Button variant="outline" onClick={() => setShowFilters(true)} aria-haspopup="dialog" className="h-14 bg-paper">
          <SlidersHorizontal size={20} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Filters</span>
          {activeFilters.length > 0 && <span className="tabular-nums">{activeFilters.length}</span>}
        </Button>
      </div>

      <Tabs label="Who to show" layoutId="discover-tabs" className="mt-5" tabs={tabs} value={ready.students ? matchType : params.get('match')} onChange={(id) => setParam('match', id, defaultTab)} />

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_16rem] xl:gap-14">
        <section aria-label="Students">
          <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line py-2.5">
            <p className="basis-full text-base font-semibold sm:basis-auto" aria-live="polite">
              {!ready.students ? 'Finding students' : loadError ? 'Couldn’t load students' : resultText()}
              {q && ready.students && !loadError && <span className="font-normal text-muted"> for “{q}”</span>}
            </p>
            <label className="flex items-center text-base text-muted">
              Sort by
              <select value={sortBy} onChange={(e) => setParam('sort', e.target.value, 'best')} className="min-h-11 cursor-pointer rounded-lg bg-page pl-1.5 pr-1 font-semibold text-ink">
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                {!SORTS.some((s) => s.id === sortBy) && <option value={sortBy}>Smart ranking</option>}
              </select>
            </label>
          </div>

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-line py-3">
              {activeFilters.map((f) => (
                <button key={f.key} type="button" onClick={() => setParam(f.key, '', '')} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sunk px-3 text-base font-medium hover:bg-line sm:min-h-10" aria-label={`Remove filter ${f.label}`}>
                  {f.label} <X size={16} aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={clearFilters} className="text-link min-h-11 px-2 text-base">Clear all</button>
            </div>
          )}

          {!ready.students ? (
            <div className="match-list" aria-busy="true">
              {Array.from({ length: 5 }).map((_, i) => <MatchRowSkeleton key={i} />)}
            </div>
          ) : loadError && peers.length === 0 ? (
            <div role="alert">
              <EmptyState
                title="We couldn’t load anyone"
                description="Check your internet connection and try again."
                action={<Button onClick={() => window.location.reload()}>Try again</Button>}
              />
            </div>
          ) : results.length === 0 ? (
            <div className="mx-auto max-w-xl pt-10">
              {!filtered && <SwapSlip getHint="What you want to learn" giveHint="What you teach" />}
              <EmptyState
                className="!px-0 !pt-8"
                title={emptyCopy()[0]}
                description={emptyCopy()[1]}
                action={(
                  <div className="flex flex-wrap justify-center gap-2">
                    {filtered && <Button onClick={resetAll}>{activeFilters.length ? 'Clear filters' : 'Clear search'}</Button>}
                    {!filtered && matchType !== 'all' && <Link to="/profile?tab=skills" className={buttonClass()}>Add skills</Link>}
                    {matchType !== 'all' && <Button variant="outline" onClick={() => setParam('match', 'all', defaultTab)}>See everyone</Button>}
                  </div>
                )}
              />
            </div>
          ) : (
            <div className="match-list">
              {results.map((s) => row(s, 'h2'))}
            </div>
          )}

          {oneWay.length > 0 && ready.students && (
            <div className="match-list pt-12">
              <div className="border-b border-line pb-5">
                <h2 className="text-2xl font-bold">These fit one way</h2>
                <p className="mt-1 max-w-xl text-base text-muted">They want something you teach, or teach something you want, but not both. An outline marks the side that’s missing.</p>
              </div>
              {oneWay.map((s) => row(s, 'h3'))}
              <Button variant="outline" onClick={() => setParam('match', 'all', defaultTab)} className="mt-6">See everyone</Button>
            </div>
          )}
        </section>

        <aside className="hidden pt-6 xl:block" aria-label="Quick filters">
          <div className="sticky top-24 space-y-6">
            {skillArea('quick-area')}
            <DayPicker value={day} onChange={(d) => setParam('day', d, 'Any')} />
            {myCollegeSwitch('quick-college')}
          </div>
        </aside>
      </div>

      <Modal
        open={showFilters}
        onClose={() => setShowFilters(false)}
        title="Filters"
        footer={(
          <>
            <Button variant="outline" onClick={clearFilters}>Clear all</Button>
            <Button onClick={() => setShowFilters(false)}>Show {results.length} {results.length === 1 ? 'student' : 'students'}</Button>
          </>
        )}
      >
        <div className="space-y-5">
          <Select id="f-skill" label="They can teach me" value={skill} onChange={(v) => setParam('skill', v, 'All')}>
            <option value="All">Any skill</option>
            {teachingSkills.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select id="f-wants" label="They want to learn" value={wants} onChange={(v) => setParam('wants', v, 'All')}>
            <option value="All">Any skill</option>
            {learningSkills.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          {skillArea('f-category')}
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
          <DayPicker value={day} onChange={(d) => setParam('day', d, 'Any')} />
          <div className="space-y-2 border-t border-line pt-4">
            {myCollegeSwitch('f-college')}
            <Switch id="f-saved" label={`Only people I saved${savedIds.length ? ` (${savedIds.length})` : ''}`} checked={savedOnly} onChange={(v) => setParam('saved', v ? '1' : '', '')} />
          </div>
        </div>
      </Modal>

      {dialog}
    </div>
  );
};

export default DiscoverPage;
