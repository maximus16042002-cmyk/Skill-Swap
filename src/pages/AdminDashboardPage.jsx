import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Users, ArrowLeftRight, CheckCircle2, XCircle, Clock, Undo2, Star, CalendarCheck,
  RefreshCw, LogOut, Sun, Moon, Search, Megaphone, Trash2, BarChart3, MessageSquareWarning,
  Activity, Info, Send, Repeat, Database, FlaskConical,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/common/Button';
import { Tabs, StatTile, Section, Pill, StarRating, EmptyState, Skeleton } from '../components/ui/primitives';
import { StatusBreakdown, BarList, ColumnChart } from '../components/admin/Charts';
import { loadAdminData, adminDeleteReview } from '../services/adminService';
import { adminOverrideSwapRequestStatus } from '../services/firestoreService';
import { subscribeToAnnouncements, publishAnnouncement, deleteAnnouncement } from '../services/announcementService';
import { aggregateRatings, rankStudents } from '../utils/gamification';
import { MCC_COURSES, APP_NAME, COLLEGE_NAME } from '../utils/constants';
import { shortCourse, timeAgo, toMillis, toDate } from '../utils/format';
import { usingEmulators } from '../services/firebase';

const STATUS = {
  pending: { label: 'Pending', tone: 'amber', color: 'var(--viz-warning)', icon: Clock },
  accepted: { label: 'Accepted', tone: 'emerald', color: 'var(--viz-good)', icon: CheckCircle2 },
  rejected: { label: 'Declined', tone: 'rose', color: 'var(--viz-critical)', icon: XCircle },
  cancelled: { label: 'Withdrawn', tone: 'slate', color: 'var(--viz-neutral)', icon: Undo2 },
};

const countBy = (items, keyFn) => {
  const map = new Map();
  items.forEach((item) => [].concat(keyFn(item)).filter(Boolean).forEach((k) => map.set(k, (map.get(k) || 0) + 1)));
  return Array.from(map.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
};

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { logoutAdmin, adminSession, isFirestoreAdmin, currentUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const live = isFirestoreAdmin;

  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState([]);

  const [studentQuery, setStudentQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [requestQuery, setRequestQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reviewQuery, setReviewQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [draft, setDraft] = useState({ title: '', body: '', tone: 'info' });
  const [publishing, setPublishing] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadAdminData({ live }));
    } catch (err) {
      toast.error('Could not load admin data', { description: err.message });
      setData({ students: [], requests: [], sessions: [], reviews: [], live });
    } finally {
      setLoading(false);
    }
  }, [live, toast]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => (live ? subscribeToAnnouncements(setAnnouncements, () => setAnnouncements([]), 20) : undefined), [live]);

  const stats = useMemo(() => {
    if (!data) return null;
    const { students, requests, sessions, reviews } = data;
    const decided = requests.filter((r) => r.status === 'accepted' || r.status === 'rejected');
    const completed = sessions.filter((s) => s.status === 'completed');
    const ratings = aggregateRatings(reviews);
    const weekAgo = Date.now() - 7 * 86400000;
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (13 - i));
      return d;
    });
    const activity = days.map((d) => {
      const next = d.getTime() + 86400000;
      return {
        label: d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }),
        short: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        value: requests.filter((r) => {
          const t = toMillis(r.createdAt);
          return t >= d.getTime() && t < next;
        }).length,
      };
    });
    return {
      students: students.length,
      activeWeek: students.filter((s) => toMillis(s.lastActiveAt) >= weekAgo).length,
      requests: requests.length,
      pending: requests.filter((r) => r.status === 'pending').length,
      acceptance: decided.length ? Math.round((decided.filter((r) => r.status === 'accepted').length / decided.length) * 100) : 0,
      sessionsCompleted: completed.length,
      hours: completed.reduce((s, x) => s + (Number(x.durationMinutes) || 0), 0) / 60,
      reviews: reviews.length,
      avgRating: reviews.length ? reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviews.length : 0,
      statusSegments: Object.entries(STATUS).map(([key, meta]) => ({ key, ...meta, value: requests.filter((r) => r.status === key).length })),
      activity,
      byCourse: countBy(students, (s) => shortCourse(s.course)).slice(0, 8),
      offered: countBy(students, (s) => s.skillsToTeach || []).slice(0, 6),
      wanted: countBy(students, (s) => s.skillsToLearn || []).slice(0, 6),
      ranked: rankStudents(students, reviews),
      ratings,
    };
  }, [data]);

  const students = useMemo(() => {
    if (!stats) return [];
    const q = studentQuery.trim().toLowerCase();
    return stats.ranked
      .filter((s) => courseFilter === 'All' || s.course === courseFilter)
      .filter((s) => !q || [s.fullName, s.email, ...(s.skillsToTeach || [])].join(' ').toLowerCase().includes(q));
  }, [stats, studentQuery, courseFilter]);

  const requests = useMemo(() => {
    if (!data) return [];
    const q = requestQuery.trim().toLowerCase();
    return [...data.requests]
      .filter((r) => statusFilter === 'all' || r.status === statusFilter)
      .filter((r) => !q || [r.senderName, r.receiverName, ...(r.offeredSkills || r.senderSkillsToTeach || [])].join(' ').toLowerCase().includes(q))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }, [data, requestQuery, statusFilter]);

  const reviews = useMemo(() => {
    if (!data) return [];
    const q = reviewQuery.trim().toLowerCase();
    return [...data.reviews]
      .filter((r) => !q || [r.reviewerName, r.revieweeName, r.comment, r.skill].join(' ').toLowerCase().includes(q))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }, [data, reviewQuery]);

  const signOut = async () => {
    await logoutAdmin();
    // In demo mode go to the student login so the demo-account panel is right there.
    navigate(usingEmulators ? '/login' : '/admin/login', { replace: true, state: { fromLogout: true } });
  };

  const override = async (r, status) => {
    setBusyId(r.id);
    try {
      await adminOverrideSwapRequestStatus(r.id, status);
      toast.info(`Demo override: ${STATUS[status]?.label || status}`, { description: 'Stored in this browser only.' });
      await refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const removeReview = async (r) => {
    if (!window.confirm(`Remove ${r.reviewerName}'s review of ${r.revieweeName}? This cannot be undone.`)) return;
    setBusyId(r.id);
    try {
      await adminDeleteReview(r.id);
      toast.success('Review removed');
      setData((d) => ({ ...d, reviews: d.reviews.filter((x) => x.id !== r.id) }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const publish = async (e) => {
    e.preventDefault();
    setPublishing(true);
    try {
      await publishAnnouncement({ ...draft, authorName: 'MCC Academic Affairs' });
      setDraft({ title: '', body: '', tone: 'info' });
      toast.success('Announcement published', { description: 'Every student sees it on their dashboard.' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="app-aurora min-h-screen bg-slate-100 text-slate-900 dark:bg-ink-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-950/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-700 via-violet-600 to-carmel-600 text-amber-200 shadow-glow-brand"><Repeat size={18} /></span>
            <span className="leading-tight">
              <span className="block text-sm font-black text-slate-900 dark:text-white">{APP_NAME} Admin</span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-carmel-600 dark:text-carmel-400">{COLLEGE_NAME}</span>
            </span>
          </Link>
          <Pill tone={live ? 'emerald' : 'amber'} className="ml-2 hidden sm:inline-flex">
            {live ? <><Database size={12} /> Live data</> : <><FlaskConical size={12} /> Demo data</>}
          </Pill>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={refresh} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]" aria-label="Refresh data"><RefreshCw size={18} className={loading ? 'animate-spin' : ''} /></button>
            <button type="button" onClick={toggleTheme} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]" aria-label="Toggle theme">{isDark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <span className="hidden items-center gap-2 px-2 text-xs font-bold text-slate-600 dark:text-slate-300 md:flex">
              <Avatar name="MCC Admin" uid="admin" avatarId="midnight" size="sm" />
              {currentUser?.email || adminSession?.email}
            </span>
            <Button variant="outline" size="sm" onClick={signOut}><LogOut size={14} /> Sign out</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-1.5">Administrator console</p>
            <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              <span className="hidden h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white sm:flex"><ShieldCheck size={20} /></span>
              Campus overview
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-500 dark:text-slate-400">Monitor exchange health, moderate reviews and talk to every student at once. Private chats are never visible to admins.</p>
          </div>
        </div>

        {!live && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
            <Info size={18} className="mt-0.5 shrink-0" />
            <p>You're in <strong>demo mode</strong> (password-only admin session), so you're seeing bundled sample data and any overrides stay in this browser. Sign in with a Firebase account listed in the <code className="rounded bg-amber-100 px-1 dark:bg-amber-500/20">admins</code> collection for live campus data, review moderation and announcements.</p>
          </div>
        )}

        <Tabs
          layoutId="admin-tabs"
          className="mb-6"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'students', label: 'Students', icon: Users, count: data?.students.length },
            { id: 'requests', label: 'Requests', icon: ArrowLeftRight, count: stats?.pending },
            { id: 'reviews', label: 'Reviews', icon: MessageSquareWarning, count: data?.reviews.length },
            { id: 'announcements', label: 'Announcements', icon: Megaphone },
          ]}
        />

        {loading && !data ? (
          <div className="grid gap-4 md:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-64 md:col-span-2" /><Skeleton className="h-64" /></div>
        ) : (
          <>
            {tab === 'overview' && stats && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <StatTile icon={Users} label="Students" value={stats.students} hint={`${stats.activeWeek} active this week`} tone="brand" />
                  <StatTile icon={ArrowLeftRight} label="Swap requests" value={stats.requests} hint={`${stats.acceptance}% acceptance rate`} tone="violet" />
                  <StatTile icon={CalendarCheck} label="Sessions done" value={stats.sessionsCompleted} hint={`${stats.hours.toFixed(1)} hours exchanged`} tone="emerald" />
                  <StatTile icon={Star} label="Avg rating" value={stats.reviews ? stats.avgRating.toFixed(2) : '—'} hint={`${stats.reviews} peer reviews`} tone="gold" />
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                  <Section title="Requests, last 14 days" icon={Activity} className="lg:col-span-2" subtitle="New swap proposals per day">
                    <ColumnChart data={stats.activity} caption="Swap requests created per day over the last 14 days" />
                  </Section>
                  <Section title="Request outcomes" icon={ArrowLeftRight} subtitle={`${stats.requests} total`}>
                    <StatusBreakdown segments={stats.statusSegments} caption="Swap requests by status" />
                  </Section>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                  <Section title="Students by course" icon={Users}>
                    <BarList data={stats.byCourse} caption="Students by course" />
                  </Section>
                  <Section title="Most offered skills" icon={CheckCircle2} subtitle="Skills students can teach">
                    <BarList data={stats.offered} color="var(--viz-series-1)" caption="Most offered skills" />
                  </Section>
                  <Section title="Most wanted skills" icon={Search} subtitle="Skills students want to learn">
                    <BarList data={stats.wanted} color="var(--viz-series-2)" caption="Most wanted skills" />
                  </Section>
                </div>

                <Section title="Top contributors" icon={Star} bodyClassName="p-2">
                  <ol>
                    {stats.ranked.slice(0, 5).map((s) => (
                      <li key={s.uid} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <span className="w-6 text-center text-sm font-black text-amber-500">{s.rank}</span>
                        <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{s.fullName}</p>
                          <p className="truncate text-xs text-slate-500">{shortCourse(s.course)} · {s.levelInfo.name}</p>
                        </div>
                        {s.rating && <StarRating value={s.rating.average} size={12} count={s.rating.count} />}
                        <span className="w-20 text-right text-sm font-black tabular-nums text-slate-900 dark:text-white">{s.xp} XP</span>
                      </li>
                    ))}
                  </ol>
                </Section>
              </div>
            )}

            {tab === 'students' && (
              <Section
                title={`${students.length} students`}
                icon={Users}
                bodyClassName=""
                action={(
                  <div className="flex gap-2">
                    <input value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder="Search name, email, skill" className="field h-9 w-48 py-1.5 text-xs sm:w-64" aria-label="Search students" />
                    <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="field hidden h-9 w-auto py-1.5 text-xs sm:block" aria-label="Filter by course">
                      <option value="All">All courses</option>
                      {MCC_COURSES.map((c) => <option key={c} value={c}>{shortCourse(c)}</option>)}
                    </select>
                  </div>
                )}
              >
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:border-white/[0.06]">
                      <tr><th className="px-5 py-3">Student</th><th className="px-3 py-3">Course</th><th className="px-3 py-3">Teaches</th><th className="px-3 py-3">XP</th><th className="px-3 py-3">Rating</th><th className="px-3 py-3">Joined</th><th className="px-5 py-3">Last active</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                      {students.map((s) => (
                        <tr key={s.uid} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size="sm" />
                              <div className="min-w-0">
                                <p className="truncate font-bold text-slate-900 dark:text-white">{s.fullName} {s.isDemo && <Pill className="ml-1">Sample</Pill>}</p>
                                <p className="truncate text-xs text-slate-500">{s.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">{shortCourse(s.course)}<br /><span className="text-slate-400">{String(s.year || '').split('(')[0]}</span></td>
                          <td className="max-w-[14rem] px-3 py-3 text-xs text-slate-600 dark:text-slate-300"><span className="line-clamp-2">{(s.skillsToTeach || []).join(', ') || '—'}</span></td>
                          <td className="px-3 py-3 font-bold tabular-nums">{s.xp}<span className="block text-[10px] font-semibold text-slate-400">Lv {s.levelInfo.level}</span></td>
                          <td className="px-3 py-3">{s.rating ? <StarRating value={s.rating.average} size={11} count={s.rating.count} /> : <span className="text-xs text-slate-400">—</span>}</td>
                          <td className="px-3 py-3 text-xs text-slate-500">{toDate(s.createdAt)?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: '2-digit' }) || '—'}</td>
                          <td className="px-5 py-3 text-xs text-slate-500">{s.lastActiveAt ? timeAgo(s.lastActiveAt) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!students.length && <EmptyState compact icon={Users} title="No students match" />}
                </div>
              </Section>
            )}

            {tab === 'requests' && (
              <Section
                title="Swap request audit"
                icon={ArrowLeftRight}
                subtitle={live ? 'Read-only: only the students involved can change a request' : 'Demo overrides are stored in this browser only'}
                bodyClassName=""
                action={<input value={requestQuery} onChange={(e) => setRequestQuery(e.target.value)} placeholder="Search names or skills" className="field h-9 w-48 py-1.5 text-xs sm:w-64" aria-label="Search requests" />}
              >
                <div className="flex flex-wrap gap-1.5 border-b border-slate-100 px-5 py-3 dark:border-white/[0.06]">
                  {['all', ...Object.keys(STATUS)].map((s) => (
                    <button key={s} type="button" onClick={() => setStatusFilter(s)} className={`chip ${statusFilter === s ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>
                      {s === 'all' ? 'All' : STATUS[s].label}
                    </button>
                  ))}
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {requests.map((r) => {
                    const meta = STATUS[r.status] || STATUS.pending;
                    return (
                      <li key={r.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Avatar name={r.senderName} uid={r.senderId} size="sm" />
                          <ArrowLeftRight size={14} className="shrink-0 text-slate-400" />
                          <Avatar name={r.receiverName} uid={r.receiverId} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{r.senderName} → {r.receiverName}</p>
                            <p className="truncate text-xs text-slate-500">
                              {(r.offeredSkills?.length ? r.offeredSkills : r.senderSkillsToTeach || []).slice(0, 2).join(', ')} ⇄ {(r.requestedSkills?.length ? r.requestedSkills : r.receiverSkillsToTeach || []).slice(0, 2).join(', ')} · {timeAgo(r.createdAt)}
                            </p>
                          </div>
                        </div>
                        <Pill tone={meta.tone} dot>{meta.label}{r.adminOverridden ? ' · overridden' : ''}</Pill>
                        {!live && (
                          <div className="flex gap-1.5">
                            <Button size="sm" variant="success" disabled={busyId === r.id || r.status === 'accepted'} onClick={() => override(r, 'accepted')}>Accept</Button>
                            <Button size="sm" variant="outline" disabled={busyId === r.id || r.status === 'rejected'} onClick={() => override(r, 'rejected')}>Decline</Button>
                            <Button size="sm" variant="ghost" disabled={busyId === r.id || r.status === 'pending'} onClick={() => override(r, 'pending')}>Reset</Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {!requests.length && <EmptyState compact icon={ArrowLeftRight} title="No requests match" />}
              </Section>
            )}

            {tab === 'reviews' && (
              <Section
                title="Review moderation"
                icon={MessageSquareWarning}
                subtitle="Remove reviews that break the campus code of conduct"
                bodyClassName=""
                action={<input value={reviewQuery} onChange={(e) => setReviewQuery(e.target.value)} placeholder="Search reviews" className="field h-9 w-48 py-1.5 text-xs sm:w-64" aria-label="Search reviews" />}
              >
                {!live ? (
                  <EmptyState compact icon={Info} title="Live admin only" description="Review moderation needs an allow-listed Firebase admin account." />
                ) : reviews.length === 0 ? (
                  <EmptyState compact icon={Star} title="No reviews yet" />
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                    {reviews.map((r) => (
                      <li key={r.id} className="flex items-start gap-3 px-5 py-4">
                        <Avatar name={r.reviewerName} uid={r.reviewerId} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{r.reviewerName} <span className="font-semibold text-slate-400">reviewed</span> {r.revieweeName}</p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500"><StarRating value={r.rating} size={12} /> {r.skill} · {timeAgo(r.createdAt)}</div>
                          {r.comment && <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">“{r.comment}”</p>}
                        </div>
                        <Button size="sm" variant="ghost" loading={busyId === r.id} onClick={() => removeReview(r)} aria-label="Remove review"><Trash2 size={14} /> Remove</Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            )}

            {tab === 'announcements' && (
              <div className="grid gap-6 lg:grid-cols-5">
                <Section title="New announcement" icon={Megaphone} className="lg:col-span-2">
                  {!live ? (
                    <EmptyState compact icon={Info} title="Live admin only" description="Publishing needs an allow-listed Firebase admin account." />
                  ) : (
                    <form onSubmit={publish} className="space-y-4">
                      <label className="block">
                        <span className="field-label">Title</span>
                        <input className="field" required maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Skill Swap Week starts Monday" />
                      </label>
                      <label className="block">
                        <span className="field-label">Message</span>
                        <textarea className="field resize-none" rows={4} maxLength={600} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Details students should know" />
                      </label>
                      <fieldset>
                        <legend className="field-label">Tone</legend>
                        <div className="flex gap-2">
                          {[['info', 'Info'], ['success', 'Celebration'], ['warning', 'Important']].map(([id, label]) => (
                            <button key={id} type="button" onClick={() => setDraft({ ...draft, tone: id })} aria-pressed={draft.tone === id} className={`chip ${draft.tone === id ? 'border-brand-400 bg-brand-600 text-white' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>{label}</button>
                          ))}
                        </div>
                      </fieldset>
                      <Button type="submit" loading={publishing} disabled={!draft.title.trim()}><Send size={16} /> Publish to all students</Button>
                    </form>
                  )}
                </Section>
                <Section title="Published" icon={Megaphone} className="lg:col-span-3" bodyClassName="p-2">
                  {announcements.length === 0 ? (
                    <EmptyState compact icon={Megaphone} title="No announcements yet" />
                  ) : (
                    <ul className="space-y-1">
                      {announcements.map((a) => (
                        <li key={a.id} className="flex items-start gap-3 rounded-xl p-3 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                          <Pill tone={{ info: 'brand', success: 'emerald', warning: 'amber' }[a.tone] || 'brand'}>{a.tone}</Pill>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{a.title}</p>
                            {a.body && <p className="mt-0.5 text-xs text-slate-500">{a.body}</p>}
                            <p className="mt-1 text-[11px] text-slate-400">{a.authorName} · {timeAgo(a.createdAt)}</p>
                          </div>
                          <button type="button" onClick={() => deleteAnnouncement(a.id).then(() => toast.info('Announcement removed')).catch((err) => toast.error(err.message))} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" aria-label="Delete announcement"><Trash2 size={15} /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboardPage;
