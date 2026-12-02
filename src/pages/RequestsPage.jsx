import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight, Inbox, Send, Handshake, Search, Check, X, Undo2, MessageCircle, CalendarPlus,
  ArrowRight, RefreshCw, Quote, Compass,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import { PageHeader, Tabs, Pill, SkillChip, EmptyState, CardSkeleton } from '../components/ui/primitives';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import {
  getReceivedSwapRequests,
  getSentSwapRequests,
  updateSwapRequestStatus,
  cancelSwapRequest,
} from '../services/firestoreService';
import { timeAgo, firstName, shortCourse } from '../utils/format';
import { celebrate } from '../utils/celebrate';

const STATUS_META = {
  pending: { label: 'Pending', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'emerald' },
  rejected: { label: 'Declined', tone: 'rose' },
  cancelled: { label: 'Withdrawn', tone: 'slate' },
};

const RequestCard = ({ request, uid, onAccept, onDecline, onWithdraw, onSchedule, busy, index, students }) => {
  const navigate = useNavigate();
  const incoming = request.receiverId === uid;
  const otherId = incoming ? request.senderId : request.receiverId;
  const otherName = incoming ? request.senderName : request.receiverName;
  const otherCourse = incoming ? request.senderCourse : request.receiverCourse;
  const other = students.find((s) => s.uid === otherId);
  const meta = STATUS_META[request.status] || STATUS_META.pending;

  // What each side teaches in this exchange (chosen skills, or full lists for older requests)
  const senderTeaches = request.offeredSkills?.length ? request.offeredSkills : request.senderSkillsToTeach || [];
  const receiverTeaches = request.requestedSkills?.length ? request.requestedSkills : request.receiverSkillsToTeach || [];
  const youLearn = incoming ? senderTeaches : receiverTeaches;
  const youTeach = incoming ? receiverTeaches : senderTeaches;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ delay: Math.min(index, 10) * 0.03 }}
      className={`surface relative overflow-hidden p-5 ${request.status === 'pending' && incoming ? 'ring-1 ring-brand-400/30' : ''}`}
    >
      {request.status === 'pending' && incoming && <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-brand-500 to-carmel-500" />}

      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <Link to={`/student/${otherId}`} aria-label={`View ${otherName}'s profile`}><Avatar name={otherName} uid={otherId} avatarId={other?.avatar} size="lg" /></Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link to={`/student/${otherId}`} className="text-base font-black text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300">{otherName}</Link>
              <Pill tone={meta.tone} dot>{meta.label}</Pill>
            </div>
            <p className="text-xs font-semibold text-slate-500">
              {incoming ? 'Sent you a proposal' : 'You proposed'} · {timeAgo(request.createdAt)}{otherCourse ? ` · ${shortCourse(otherCourse)}` : ''}
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-500/[0.08]">
                <p className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-300">You learn</p>
                <div className="flex flex-wrap gap-1">{youLearn.slice(0, 4).map((s) => <SkillChip key={s} skill={s} size="sm" />)}{!youLearn.length && <span className="text-xs text-slate-400">—</span>}</div>
              </div>
              <ArrowLeftRight size={16} className="mx-auto hidden text-slate-400 sm:block" />
              <div className="rounded-2xl bg-brand-50 p-3 dark:bg-brand-500/[0.08]">
                <p className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-brand-700 dark:text-brand-300">You teach</p>
                <div className="flex flex-wrap gap-1">{youTeach.slice(0, 4).map((s) => <SkillChip key={s} skill={s} size="sm" />)}{!youTeach.length && <span className="text-xs text-slate-400">—</span>}</div>
              </div>
            </div>

            {request.message && (
              <p className="mt-3 flex gap-2 rounded-2xl border border-slate-100 bg-slate-50/60 p-3 text-sm italic leading-relaxed text-slate-600 dark:border-white/[0.05] dark:bg-white/[0.02] dark:text-slate-300">
                <Quote size={14} className="mt-0.5 shrink-0 text-slate-300 dark:text-slate-600" /> {request.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 md:w-44 md:flex-col">
          {request.status === 'pending' && incoming && (
            <>
              <button type="button" disabled={busy} onClick={() => onAccept(request)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50">
                <Check size={16} /> Accept Swap
              </button>
              <button type="button" disabled={busy} onClick={() => onDecline(request)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
                <X size={16} /> Decline
              </button>
            </>
          )}
          {request.status === 'pending' && !incoming && (
            <button type="button" disabled={busy} onClick={() => onWithdraw(request)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50 dark:border-white/10 dark:text-slate-300">
              <Undo2 size={16} /> Withdraw
            </button>
          )}
          {request.status === 'accepted' && (
            <>
              <button type="button" onClick={() => navigate(`/messages/${request.id}`)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-glow-brand transition hover:bg-brand-500">
                <MessageCircle size={16} /> Message
              </button>
              <button type="button" onClick={() => onSchedule(request)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5">
                <CalendarPlus size={16} /> Schedule
              </button>
            </>
          )}
          {(request.status === 'rejected' || request.status === 'cancelled') && (
            <Link to={`/student/${otherId}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5">
              View profile <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
};

const RequestsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { requests, uid, ready, errors, students } = useAppData();

  const [tab, setTab] = useState('incoming');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [scheduleFor, setScheduleFor] = useState(null);
  const [fallback, setFallback] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Live listener unavailable (e.g. offline first load): fetch once instead.
  const loadFallback = useCallback(async () => {
    if (!uid) return;
    setRefreshing(true);
    try {
      const [received, sent] = await Promise.all([getReceivedSwapRequests(uid), getSentSwapRequests(uid)]);
      setFallback([...received, ...sent]);
    } catch (err) {
      toast.error('Could not load requests', { description: err.message });
    } finally {
      setRefreshing(false);
    }
  }, [uid, toast]);

  useEffect(() => {
    if (errors.requests) loadFallback();
  }, [errors.requests, loadFallback]);

  const source = errors.requests && fallback ? fallback : requests;

  const buckets = useMemo(() => ({
    incoming: source.filter((r) => r.receiverId === uid),
    sent: source.filter((r) => r.senderId === uid),
    partners: source.filter((r) => r.status === 'accepted'),
  }), [source, uid]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return buckets[tab]
      .filter((r) => status === 'all' || r.status === status)
      .filter((r) => {
        if (!q) return true;
        const hay = [r.senderName, r.receiverName, ...(r.offeredSkills || []), ...(r.requestedSkills || []), r.message].join(' ').toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0));
  }, [buckets, tab, status, query]);

  const counts = {
    incoming: buckets.incoming.filter((r) => r.status === 'pending').length,
    sent: buckets.sent.filter((r) => r.status === 'pending').length,
    partners: buckets.partners.length,
  };

  const run = async (request, fn, success) => {
    setBusyId(request.id);
    try {
      await fn();
      success?.();
      if (errors.requests) loadFallback();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const onAccept = (r) => run(r, () => updateSwapRequestStatus(r.id, 'accepted', uid), () => {
    celebrate();
    toast.success(`You and ${firstName(r.senderName)} are now swap partners!`, {
      description: 'A private chat has been opened for you both.',
      action: { label: 'Say hello', onClick: () => navigate(`/messages/${r.id}`) },
    });
  });
  const onDecline = (r) => run(r, () => updateSwapRequestStatus(r.id, 'rejected', uid), () => toast.info('Request declined'));
  const onWithdraw = (r) => run(r, () => cancelSwapRequest(r.id, uid), () => toast.info('Request withdrawn'));

  const emptyCopy = {
    incoming: { icon: Inbox, title: 'No incoming requests', description: 'When classmates propose a swap with you, it lands here. A complete profile attracts more requests!' },
    sent: { icon: Send, title: 'You haven’t sent any requests', description: 'Find someone who teaches what you want to learn and propose a swap.' },
    partners: { icon: Handshake, title: 'No swap partners yet', description: 'Accepted swaps appear here with quick links to chat and schedule sessions.' },
  }[tab];

  return (
    <div>
      <PageHeader
        eyebrow="Skill Swap Requests"
        title="Requests"
        icon={ArrowLeftRight}
        description="Review proposals, track what you've sent, and jump into chats with your partners."
        actions={errors.requests && (
          <button type="button" onClick={loadFallback} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 dark:border-white/10 dark:text-slate-300">
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        )}
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          layoutId="requests-tabs"
          value={tab}
          onChange={(t) => { setTab(t); setStatus('all'); }}
          tabs={[
            { id: 'incoming', label: 'Incoming Requests', icon: Inbox, count: counts.incoming },
            { id: 'sent', label: 'Sent Requests', icon: Send, count: counts.sent },
            { id: 'partners', label: 'Partners', icon: Handshake, count: counts.partners },
          ]}
        />
        <div className="relative lg:w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search names or skills" className="field h-10 pl-9" aria-label="Search requests" />
        </div>
      </div>

      {tab !== 'partners' && (
        <div className="mb-5 flex flex-wrap gap-1.5">
          {['all', 'pending', 'accepted', 'rejected', 'cancelled'].map((s) => {
            const n = s === 'all' ? buckets[tab].length : buckets[tab].filter((r) => r.status === s).length;
            return (
              <button key={s} type="button" onClick={() => setStatus(s)} className={`chip capitalize ${status === s ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900' : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300'}`}>
                {s === 'all' ? 'All' : STATUS_META[s].label} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {!ready.requests && !fallback ? (
        <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div>
      ) : list.length === 0 ? (
        <div className="surface">
          <EmptyState
            {...(query || status !== 'all' ? { icon: Search, title: 'Nothing matches those filters', description: 'Try clearing the search or status filter.' } : emptyCopy)}
            action={<Link to="/discover" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500"><Compass size={16} /> Discover students</Link>}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {list.map((r, i) => (
              <RequestCard
                key={r.id}
                request={r}
                uid={uid}
                index={i}
                students={students}
                busy={busyId === r.id}
                onAccept={onAccept}
                onDecline={onDecline}
                onWithdraw={onWithdraw}
                onSchedule={(req) => setScheduleFor(req.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <ScheduleSessionModal open={Boolean(scheduleFor)} initialRequestId={scheduleFor} onClose={() => setScheduleFor(null)} />
    </div>
  );
};

export default RequestsPage;
