import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles, Compass, CalendarPlus, ArrowLeftRight, CalendarDays, Star, UserCheck, ChevronRight,
  Inbox, MessageCircle, CheckCircle2, Circle, Megaphone, TrendingUp, Flame, MapPin, Clock, Award,
  PartyPopper, Lightbulb, Check, X,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import { ProgressRing, Section, StatTile, EmptyState, SkillChip, Pill, ProgressBar, CardSkeleton } from '../components/ui/primitives';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import ReviewModal from '../components/features/ReviewModal';
import AiStudyPlannerModal from '../components/features/AiStudyPlannerModal';
import StudyCirclesModal from '../components/features/StudyCirclesModal';
import NotificationItem from '../components/shell/NotificationItem';
import { MatchBadge } from '../components/features/StudentCard';
import { getIcon } from '../components/ui/iconRegistry';
import { updateSwapRequestStatus } from '../services/firestoreService';
import { markNotificationRead } from '../services/notificationService';
import { calculateProfileCompletion, getProfileChecklist } from '../utils/profile';
import { advancedFilterStudents, getMatchReasons } from '../utils/matching';
import { categorizeSkill } from '../utils/skillCatalog';
import { greeting, firstName, timeUntil, formatDateTime, formatDuration, timeAgo, toDate } from '../utils/format';
import { otherParticipantName, otherParticipantId } from '../utils/sessions';
import { celebrate } from '../utils/celebrate';

const ANNOUNCEMENT_TONES = {
  info: 'from-brand-600/90 to-violet-600/90',
  success: 'from-emerald-600/90 to-teal-600/90',
  warning: 'from-amber-500/90 to-orange-600/90',
};

const Hero = ({ onSchedule, onOpenPlanner, onOpenCircles }) => {
  const { me, levelInfo, xp, pendingIncoming, sessionGroups, unreadConversations } = useAppData();
  const name = firstName(me?.fullName);
  const todo = pendingIncoming.length + sessionGroups.needsResponse.length + unreadConversations.length;
  const subtitle = todo > 0
    ? `You have ${todo} thing${todo === 1 ? '' : 's'} waiting — requests, session invites and unread chats below.`
    : sessionGroups.upcoming.length
      ? `Your next session is ${timeUntil(sessionGroups.upcoming[0].scheduledAt)}. Keep the momentum going!`
      : 'Find a peer, swap a skill, and grow together this week.';

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-brand-800 via-violet-800 to-carmel-800 p-6 text-white shadow-lift sm:p-8">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-30 mask-fade-b" />
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-carmel-500/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-brand-400/30 blur-3xl" />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-200/90">{greeting()}</p>
          <h1 className="mt-1.5 text-3xl font-black tracking-tight sm:text-4xl">Hey {name} <span className="inline-block origin-[70%_70%] animate-wiggle">👋</span></h1>
          <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">{subtitle}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link to="/discover" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-black text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-50">
              <Compass size={16} /> Find matches
            </Link>
            <button type="button" onClick={onOpenPlanner} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-black text-slate-950 shadow-lg transition hover:-translate-y-0.5 hover:from-amber-300">
              <Sparkles size={16} /> AI Study Planner
            </button>
            <button type="button" onClick={onOpenCircles} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold backdrop-blur transition hover:bg-white/20">
              Study Circles
            </button>
            <button type="button" onClick={onSchedule} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold backdrop-blur transition hover:bg-white/20">
              <CalendarPlus size={16} /> Schedule
            </button>
          </div>
        </div>
        <Link to="/achievements" className="group flex items-center gap-4 self-start rounded-3xl border border-white/15 bg-white/10 p-4 pr-6 backdrop-blur-md transition hover:bg-white/15 md:self-auto">
          <ProgressRing value={levelInfo.progress} size={84} stroke={7} tone="gold">
            <span className="text-center leading-none">
              <span className="block text-[9px] font-black uppercase tracking-widest text-amber-200">Level</span>
              <span className="block text-2xl font-black">{levelInfo.level}</span>
            </span>
          </ProgressRing>
          <div>
            <p className="text-lg font-black">{levelInfo.name}</p>
            <p className="text-sm font-bold tabular-nums text-amber-200">{xp.total} XP</p>
            <p className="mt-0.5 text-xs text-white/70">{levelInfo.next ? `${levelInfo.next.min - xp.total} XP to ${levelInfo.next.name}` : 'Campus Legend!'}</p>
          </div>
        </Link>
      </div>
    </section>
  );
};

const AttentionList = ({ onReview }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const { pendingIncoming, sessionGroups, sessionsToReview, unreadConversations, uid, ready } = useAppData();
  const [busyId, setBusyId] = useState(null);

  const respond = async (request, status) => {
    setBusyId(request.id);
    try {
      await updateSwapRequestStatus(request.id, status, uid);
      if (status === 'accepted') {
        celebrate();
        toast.success(`You and ${firstName(request.senderName)} are now swap partners!`, {
          action: { label: 'Say hello', onClick: () => navigate(`/messages/${request.id}`) },
        });
      } else {
        toast.info('Request declined');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const items = [
    ...pendingIncoming.map((r) => ({ kind: 'request', id: `r-${r.id}`, data: r })),
    ...sessionGroups.needsResponse.map((s) => ({ kind: 'session', id: `s-${s.id}`, data: s })),
    ...sessionGroups.toComplete.map((s) => ({ kind: 'complete', id: `c-${s.id}`, data: s })),
    ...sessionsToReview.map((s) => ({ kind: 'review', id: `v-${s.id}`, data: s })),
    ...unreadConversations.map((c) => ({ kind: 'chat', id: `m-${c.id}`, data: c })),
  ];

  if (!ready.requests || !ready.sessions) {
    return <div className="space-y-3 p-5"><CardSkeleton lines={1} /><CardSkeleton lines={1} /></div>;
  }

  if (!items.length) {
    return <EmptyState compact icon={CheckCircle2} title="You're all caught up" description="New requests, session invites and messages will show up here." />;
  }

  return (
    <ul className="divide-y divide-slate-100 dark:divide-white/[0.05]">
      {items.slice(0, 6).map(({ kind, id, data }) => {
        if (kind === 'request') {
          return (
            <li key={id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <Avatar name={data.senderName} uid={data.senderId} size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  <Link to={`/student/${data.senderId}`} className="hover:underline">{data.senderName}</Link> wants to swap
                </p>
                <p className="truncate text-xs text-slate-500">
                  Learn <strong className="text-slate-700 dark:text-slate-300">{(data.offeredSkills?.length ? data.offeredSkills : data.senderSkillsToTeach).slice(0, 2).join(', ') || '—'}</strong>
                  {' · '}Teach <strong className="text-slate-700 dark:text-slate-300">{(data.requestedSkills?.length ? data.requestedSkills : data.receiverSkillsToTeach).slice(0, 2).join(', ') || '—'}</strong>
                  {' · '}{timeAgo(data.createdAt)}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={busyId === data.id} onClick={() => respond(data, 'accepted')} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"><Check size={14} /> Accept</button>
                <button type="button" disabled={busyId === data.id} onClick={() => respond(data, 'rejected')} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"><X size={14} /> Decline</button>
              </div>
            </li>
          );
        }
        if (kind === 'chat') {
          const otherId = otherParticipantId(data, uid);
          return (
            <li key={id}>
              <Link to={`/messages/${data.id}`} className="flex items-center gap-3 p-4 transition hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                <Avatar name={otherParticipantName(data, uid)} uid={otherId} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">New message from {otherParticipantName(data, uid)}</p>
                  <p className="truncate text-xs text-slate-500">{data.lastMessage}</p>
                </div>
                <MessageCircle size={16} className="text-brand-500" />
              </Link>
            </li>
          );
        }
        const partner = otherParticipantName(data, uid);
        const copy = {
          session: { title: `${partner} proposed a ${data.skill} session`, icon: CalendarDays, cta: 'Respond', to: '/sessions' },
          complete: {
            title: (data.completedBy || []).length > 0
              ? `${partner} marked your ${data.skill} session complete — press to approve`
              : `Did your ${data.skill} session with ${partner} happen?`,
            icon: PartyPopper,
            cta: (data.completedBy || []).length > 0 ? 'Approve complete' : 'Session complete',
            to: '/sessions',
          },
          review: { title: `Rate your ${data.skill} session with ${partner}`, icon: Star, cta: 'Review', to: null },
        }[kind];
        const Icon = copy.icon;
        return (
          <li key={id} className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"><Icon size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{copy.title}</p>
              <p className="text-xs text-slate-500">{formatDateTime(data.scheduledAt)} · {formatDuration(data.durationMinutes)}</p>
            </div>
            {copy.to ? (
              <Link to={copy.to} className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-brand-600 dark:bg-white dark:text-slate-900">{copy.cta}</Link>
            ) : (
              <button type="button" onClick={() => onReview(data)} className="rounded-xl bg-gradient-to-r from-amber-400 to-gold-500 px-3 py-2 text-xs font-bold text-slate-950">{copy.cta}</button>
            )}
          </li>
        );
      })}
    </ul>
  );
};

const SmartPicks = () => {
  const { peers, me, ratings, xpByUid, ready, requests, uid } = useAppData();
  const picks = useMemo(() => {
    if (!me) return [];
    // Recommend people you aren't already swapping with (pending or accepted).
    const connected = new Set(
      requests
        .filter((r) => r.status === 'pending' || r.status === 'accepted')
        .map((r) => (r.senderId === uid ? r.receiverId : r.senderId))
    );
    return advancedFilterStudents(peers.filter((p) => !connected.has(p.uid)), { currentUserProfile: me, ratings, xpByUid, sortBy: 'affinity' })
      .filter((s) => s.matchScore > 0)
      .slice(0, 6);
  }, [peers, me, ratings, xpByUid, requests, uid]);

  if (!ready.students) return <div className="grid gap-3 p-5 sm:grid-cols-2"><CardSkeleton /><CardSkeleton /></div>;

  if (!picks.length) {
    return (
      <EmptyState
        compact
        icon={Lightbulb}
        title="Add skills to unlock smart picks"
        description="We match you with students who teach what you want to learn — and want what you teach."
        action={<Link to="/profile" className="text-sm font-bold text-brand-600 hover:underline dark:text-brand-400">Update your skills →</Link>}
      />
    );
  }

  return (
    <div className="grid gap-3 p-4 sm:grid-cols-2">
      {picks.map((s, i) => {
        const reasons = getMatchReasons(me, s, s.rating);
        return (
          <motion.div key={s.uid} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link to={`/student/${s.uid}`} className="surface-muted group flex h-full flex-col gap-3 p-4 transition hover:border-brand-300 hover:bg-white dark:hover:border-brand-400/30 dark:hover:bg-white/[0.05]">
              <div className="flex items-center gap-3">
                <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-300">{s.fullName}</p>
                  <p className="truncate text-xs text-slate-500">{s.isTwoWay ? 'Two-way match' : 'Great fit'}{s.isDemo ? ' · Sample' : ''}</p>
                </div>
                <MatchBadge score={s.matchScore} size={44} />
              </div>
              <ul className="space-y-1">
                {reasons.slice(0, 2).map((r) => (
                  <li key={r} className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <Sparkles size={12} className="mt-0.5 shrink-0 text-amber-500" /> {r}
                  </li>
                ))}
              </ul>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
};

const CampusPulse = () => {
  const { students } = useAppData();
  const { offered, wanted, gaps } = useMemo(() => {
    const count = (key) => {
      const map = new Map();
      students.forEach((s) => (s[key] || []).forEach((skill) => {
        const k = skill.trim();
        map.set(k, (map.get(k) || 0) + 1);
      }));
      return map;
    };
    const o = count('skillsToTeach');
    const w = count('skillsToLearn');
    const top = (m) => Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const lowerOffered = new Map(Array.from(o.entries()).map(([k, v]) => [k.toLowerCase(), v]));
    const g = Array.from(w.entries())
      .map(([k, v]) => ({ skill: k, demand: v, supply: lowerOffered.get(k.toLowerCase()) || 0 }))
      .filter((x) => x.demand > x.supply)
      .sort((a, b) => (b.demand - b.supply) - (a.demand - a.supply))
      .slice(0, 3);
    return { offered: top(o), wanted: top(w), gaps: g };
  }, [students]);

  const Bars = ({ data, tone }) => {
    const max = Math.max(1, ...data.map(([, v]) => v));
    return (
      <ul className="space-y-2.5">
        {data.map(([skill, v]) => (
          <li key={skill}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="truncate font-bold text-slate-700 dark:text-slate-200">{skill}</span>
              <span className="font-bold tabular-nums text-slate-400">{v}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
              <motion.div initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }} transition={{ duration: 0.8 }} className={`h-full rounded-full ${tone}`} />
            </div>
          </li>
        ))}
        {!data.length && <li className="text-xs text-slate-400">Not enough data yet.</li>}
      </ul>
    );
  };

  return (
    <div className="grid gap-6 p-5 md:grid-cols-3">
      <div>
        <p className="mb-3 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-brand-600 dark:text-brand-400"><TrendingUp size={14} /> Most offered</p>
        <Bars data={offered} tone="bg-gradient-to-r from-brand-500 to-violet-500" />
      </div>
      <div>
        <p className="mb-3 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-carmel-600 dark:text-carmel-400"><Flame size={14} /> Most wanted</p>
        <Bars data={wanted} tone="bg-gradient-to-r from-carmel-500 to-amber-500" />
      </div>
      <div>
        <p className="mb-3 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400"><Lightbulb size={14} /> Teaching opportunities</p>
        <ul className="space-y-2">
          {gaps.map((g) => (
            <li key={g.skill} className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 dark:border-amber-500/20 dark:bg-amber-500/10">
              <p className="text-xs font-black text-amber-900 dark:text-amber-200">{g.skill}</p>
              <p className="text-[11px] text-amber-700 dark:text-amber-300/80">{g.demand} want it · {g.supply} teach it · {categorizeSkill(g.skill)}</p>
            </li>
          ))}
          {!gaps.length && <li className="text-xs text-slate-400">Supply meets demand — nice work, campus!</li>}
        </ul>
      </div>
    </div>
  );
};

const NextSession = ({ onSchedule }) => {
  const { nextSession, uid } = useAppData();
  if (!nextSession) {
    return (
      <div className="surface relative overflow-hidden p-5">
        <p className="eyebrow">Next session</p>
        <p className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">Nothing booked yet</p>
        <p className="mt-1 text-xs text-slate-500">Lock in a time with a swap partner — it takes 20 seconds.</p>
        <button type="button" onClick={onSchedule} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-500"><CalendarPlus size={14} /> Schedule</button>
      </div>
    );
  }
  const start = toDate(nextSession.scheduledAt);
  return (
    <Link to="/sessions" className="surface surface-interactive relative block overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-400/20 blur-2xl" />
      <div className="flex items-center justify-between">
        <p className="eyebrow !text-emerald-600 dark:!text-emerald-400">Next session</p>
        <Pill tone="emerald">{timeUntil(start)}</Pill>
      </div>
      <p className="mt-2 text-lg font-black text-slate-900 dark:text-white">{nextSession.skill}</p>
      <p className="text-sm text-slate-500">with {otherParticipantName(nextSession, uid)}</p>
      <div className="mt-3 space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <p className="flex items-center gap-1.5"><Clock size={13} /> {formatDateTime(start)} · {formatDuration(nextSession.durationMinutes)}</p>
        <p className="flex items-center gap-1.5"><MapPin size={13} /> {nextSession.venue}</p>
      </div>
    </Link>
  );
};

const ProfileChecklist = () => {
  const { me } = useAppData();
  const completion = calculateProfileCompletion(me);
  if (completion >= 100) return null;
  const items = getProfileChecklist(me);
  return (
    <Section title="Complete your profile" icon={UserCheck} subtitle={`${completion}% done · complete profiles get 3× more requests`}>
      <ProgressBar value={completion / 100} className="mb-4" />
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.id}>
            <Link to="/profile" className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm transition hover:bg-slate-50 dark:hover:bg-white/[0.03]">
              {it.done ? <CheckCircle2 size={17} className="text-emerald-500" /> : <Circle size={17} className="text-slate-300 dark:text-slate-600" />}
              <span className={it.done ? 'text-slate-400 line-through' : 'font-semibold text-slate-700 dark:text-slate-200'}>{it.label}</span>
              {!it.done && <span className="ml-auto text-[10px] font-black text-brand-500">+{it.weight}%</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
};

const NextBadge = () => {
  const { achievements } = useAppData();
  const next = achievements.filter((a) => !a.unlocked).sort((a, b) => b.progress - a.progress)[0];
  const unlocked = achievements.filter((a) => a.unlocked).length;
  if (!next) return null;
  const Icon = getIcon(next.icon, Award);
  return (
    <Link to="/achievements" className="surface surface-interactive block p-5">
      <div className="flex items-center justify-between">
        <p className="eyebrow !text-amber-600 dark:!text-amber-400">Next badge</p>
        <span className="text-xs font-bold text-slate-400">{unlocked}/{achievements.length} unlocked</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-glow-gold"><Icon size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-slate-900 dark:text-white">{next.name}</p>
          <p className="truncate text-xs text-slate-500">{next.description}</p>
        </div>
      </div>
      <ProgressBar value={next.progress} tone="gold" className="mt-3" />
      <p className="mt-1.5 text-right text-[11px] font-bold tabular-nums text-slate-400">{next.value}/{next.target}</p>
    </Link>
  );
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const { announcements, acceptedSwaps, sessionGroups, myRating, me, notifications, badgeCounts } = useAppData();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [circlesOpen, setCirclesOpen] = useState(false);
  const [reviewSession, setReviewSession] = useState(null);
  const completion = calculateProfileCompletion(me);

  return (
    <div className="space-y-6">
      <Hero
        onSchedule={() => setScheduleOpen(true)}
        onOpenPlanner={() => setPlannerOpen(true)}
        onOpenCircles={() => setCirclesOpen(true)}
      />

      {announcements.slice(0, 1).map((a) => (
        <div key={a.id} className={`flex items-start gap-3 rounded-2xl bg-gradient-to-r p-4 text-white shadow-card ${ANNOUNCEMENT_TONES[a.tone] || ANNOUNCEMENT_TONES.info}`}>
          <Megaphone size={20} className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-black">{a.title}</p>
            {a.body && <p className="mt-0.5 text-sm text-white/85">{a.body}</p>}
            <p className="mt-1 text-[11px] font-semibold text-white/70">{a.authorName} · {timeAgo(a.createdAt)}</p>
          </div>
        </div>
      ))}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={ArrowLeftRight} label="Swap partners" value={acceptedSwaps.length} hint={badgeCounts.requests ? `${badgeCounts.requests} pending for you` : 'Active exchanges'} tone="brand" onClick={() => navigate('/requests')} />
        <StatTile icon={CalendarDays} label="Upcoming" value={sessionGroups.upcoming.length} hint={`${sessionGroups.past.filter((s) => s.status === 'completed').length} completed`} tone="emerald" onClick={() => navigate('/sessions')} />
        <StatTile icon={Star} label="Rating" value={myRating ? myRating.average.toFixed(1) : '—'} hint={myRating ? `${myRating.count} review${myRating.count === 1 ? '' : 's'}` : 'No reviews yet'} tone="gold" onClick={() => navigate(`/student/${me?.uid}`)} />
        <StatTile icon={UserCheck} label="Profile" value={`${completion}%`} hint={completion === 100 ? 'Looking sharp!' : 'Finish for more matches'} tone="violet" onClick={() => navigate('/profile')} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Needs your attention" icon={Inbox} bodyClassName="" action={<Link to="/requests" className="flex items-center text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">All requests <ChevronRight size={14} /></Link>}>
            <AttentionList onReview={setReviewSession} />
          </Section>

          <Section title="Smart picks for you" icon={Sparkles} subtitle="Ranked by skill fit, shared availability and reputation" bodyClassName="" action={<Link to="/discover" className="flex items-center text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">Discover <ChevronRight size={14} /></Link>}>
            <SmartPicks />
          </Section>

          <Section title="Campus pulse" icon={TrendingUp} subtitle="What Mount Carmel is teaching and learning right now" bodyClassName="">
            <CampusPulse />
          </Section>
        </div>

        <div className="space-y-6">
          <NextSession onSchedule={() => setScheduleOpen(true)} />
          <ProfileChecklist />
          <NextBadge />
          <Section title="Recent activity" icon={Sparkles} bodyClassName="p-2" action={<Link to="/notifications" className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">View all</Link>}>
            {notifications.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-slate-500">Activity from your swaps will appear here.</p>
            ) : (
              notifications.slice(0, 5).map((n) => (
                <NotificationItem key={n.id} notification={n} compact onClick={() => { if (!n.read) markNotificationRead(n.id); navigate(n.link); }} />
              ))
            )}
          </Section>
        </div>
      </div>

      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
      <ReviewModal open={Boolean(reviewSession)} session={reviewSession} onClose={() => setReviewSession(null)} />
      <AiStudyPlannerModal isOpen={plannerOpen} onClose={() => setPlannerOpen(false)} />
      <StudyCirclesModal isOpen={circlesOpen} onClose={() => setCirclesOpen(false)} />
    </div>
  );
};

export default DashboardPage;
