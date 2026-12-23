import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/common/Button';
import { buttonClass } from '../components/common/buttonStyles';
import SwapSlip from '../components/swap/SwapSlip';
import { MatchRowSkeleton } from '../components/swap/MatchRow';
import { PageHeader, Tabs, EmptyState } from '../components/ui/primitives';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import {
  getReceivedSwapRequests,
  getSentSwapRequests,
  updateSwapRequestStatus,
  cancelSwapRequest,
} from '../services/firestoreService';
import { swapFromMySide } from '../utils/swaps';
import { timeAgo, firstName, joinWords, shortCourse, toMillis } from '../utils/format';

const TABS = ['received', 'sent', 'swapping'];
const STATUSES = [['all', 'All'], ['pending', 'Waiting'], ['accepted', 'Accepted'], ['rejected', 'Declined'], ['cancelled', 'Withdrawn']];
const NAME_LINK = '-my-2.5 inline-block py-2.5 hover:underline hover:decoration-2 hover:underline-offset-4';

const NOTHING = {
  received: ['No one has asked yet', 'When someone wants to swap with you, their request lands here.'],
  sent: ['You haven’t asked anyone yet', 'Find someone who teaches what you want to learn, and ask.'],
  swapping: ['No swaps yet', 'Once one of you says yes, you’ll find each other here.'],
};

const ago = (value) => {
  const text = timeAgo(value);
  return /ago$|now$/.test(text) ? text : `on ${text}`;
};

const whatHappened = ({ status, createdAt, updatedAt }, incoming, them) => {
  if (status === 'pending') return `${incoming ? 'Asked you' : 'You asked'} ${ago(createdAt)}`;
  const when = ago(updatedAt || createdAt);
  if (status === 'cancelled') return `${incoming ? `${them} took it back` : 'You took it back'} ${when}`;
  return `${incoming ? 'You' : them} ${status === 'accepted' ? 'said yes' : 'declined'} ${when}`;
};

const RequestRow = ({ request, uid, avatar, busy, justSaidYes, onAnswer, onWithdraw, onSchedule }) => {
  const { incoming, id, name, course, get, give } = swapFromMySide(request, uid);
  const them = firstName(name);
  const { status } = request;
  const hello = useRef(null);
  useEffect(() => {
    // The Accept button is gone, so hand the keyboard to what comes next.
    if (justSaidYes) hello.current?.focus({ preventScroll: true });
  }, [justSaidYes]);

  if (status === 'rejected' || status === 'cancelled') {
    return (
      <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line py-4">
        <Avatar name={name} uid={id} avatarId={avatar} size="md" />
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="text-lg font-semibold leading-snug"><Link to={`/student/${id}`} className={NAME_LINK}>{name}</Link></h2>
          <p className="text-base leading-snug text-muted">
            {whatHappened(request, incoming, them)}. {get.length > 0 && give.length > 0 && `It was ${joinWords(get, 2)} for ${joinWords(give, 2)}.`}
          </p>
        </div>
      </li>
    );
  }

  const accepted = status === 'accepted';
  return (
    <li className="match-row border-b border-line py-6">
      <div className="flex items-start gap-3 [grid-area:who]">
        <Avatar name={name} uid={id} avatarId={avatar} size="md" />
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight [overflow-wrap:anywhere]"><Link to={`/student/${id}`} className={NAME_LINK}>{name}</Link></h2>
          <p className="mt-0.5 text-base leading-snug text-muted">
            {shortCourse(course)}
            <span className="block">{whatHappened(request, incoming, them)}</span>
          </p>
        </div>
      </div>
      <SwapSlip
        className="[grid-area:slip]"
        them={them}
        get={get}
        give={give}
        getHint={incoming ? `${them} didn’t pick a skill to teach` : 'You didn’t pick a skill to learn'}
        giveHint={incoming ? `${them} didn’t pick a skill to learn` : 'You didn’t pick a skill to teach'}
        fill={accepted || incoming ? 'solid' : 'soft'}
        size={incoming && !accepted ? 'lg' : 'md'}
        joined={accepted}
      />
      {request.message && (
        <p className={`text-base [grid-area:days] [overflow-wrap:anywhere] ${accepted ? 'line-clamp-2 text-muted' : ''}`}>
          {incoming ? '' : 'You wrote: '}“{request.message}”
        </p>
      )}
      <div className="match-act">
        {accepted ? (
          <>
            <Link ref={hello} to={`/messages/${request.id}`} className={buttonClass()}>{justSaidYes ? 'Say hello' : 'Message'}</Link>
            <Button variant="outline" onClick={() => onSchedule(request)}>Schedule</Button>
          </>
        ) : incoming ? (
          <>
            <Button disabled={busy} onClick={() => onAnswer(request, 'accepted')} aria-label={`Accept ${them}’s request`}>Accept</Button>
            <Button variant="outline" disabled={busy} onClick={() => onAnswer(request, 'rejected')} aria-label={`Decline ${them}’s request`}>Decline</Button>
          </>
        ) : (
          <Button variant="outline" disabled={busy} onClick={() => onWithdraw(request)} aria-label={`Withdraw your request to ${them}`}>Withdraw</Button>
        )}
      </div>
    </li>
  );
};

const RequestsPage = () => {
  const toast = useToast();
  const { requests, uid, ready, errors, students } = useAppData();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'received';

  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [saidYes, setSaidYes] = useState([]);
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
      toast.error('Couldn’t load your requests', { description: err.message });
    } finally {
      setRefreshing(false);
    }
  }, [uid, toast]);

  useEffect(() => {
    if (errors.requests) loadFallback();
  }, [errors.requests, loadFallback]);

  const source = errors.requests && fallback ? fallback : requests;

  const buckets = useMemo(() => ({
    received: source.filter((r) => r.receiverId === uid),
    sent: source.filter((r) => r.senderId === uid),
    swapping: source.filter((r) => r.status === 'accepted'),
  }), [source, uid]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    // One you just accepted keeps its place until you leave the page.
    const first = (r) => (r.status === 'pending' || saidYes.includes(r.id) ? 0 : 1);
    return buckets[tab]
      .filter((r) => tab === 'swapping' || status === 'all' || r.status === status || saidYes.includes(r.id))
      .filter((r) => !q || [r.senderName, r.receiverName, ...(r.offeredSkills || []), ...(r.requestedSkills || []), r.message].join(' ').toLowerCase().includes(q))
      .sort((a, b) => first(a) - first(b) || toMillis(b.createdAt) - toMillis(a.createdAt));
  }, [buckets, tab, status, query, saidYes]);

  const waiting = (key) => buckets[key].filter((r) => r.status === 'pending');
  const waitingNames = waiting('received').map((r) => firstName(r.senderName));

  const run = async (request, save, done) => {
    setBusyId(request.id);
    try {
      await save();
      done?.();
      if (errors.requests) loadFallback();
    } catch (err) {
      setSaidYes((ids) => ids.filter((id) => id !== request.id));
      toast.error('Couldn’t save that', { description: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const answer = (r, next) => {
    if (next === 'accepted') setSaidYes((ids) => [...ids, r.id]);
    run(r, () => updateSwapRequestStatus(r.id, next, uid), () => {
      if (next === 'accepted') toast.success(`You’re swapping with ${firstName(r.senderName)}`, { description: 'You can chat now, and pick a time to meet.' });
      else toast.info(`You declined ${firstName(r.senderName)}’s request`);
    });
  };
  const withdraw = (r) => run(r, () => cancelSwapRequest(r.id, uid), () => toast.info('You took your request back'));

  const filtered = query.trim() || (tab !== 'swapping' && status !== 'all');
  const [title, description] = filtered ? ['Nothing matches that', 'Try another name or skill, or show all of them.'] : NOTHING[tab];

  return (
    <div>
      <PageHeader
        title="Requests"
        description={waitingNames.length ? `${joinWords(waitingNames, 3)} ${waitingNames.length === 1 ? 'is' : 'are'} waiting for your answer.` : 'Swaps you’ve been asked for, and swaps you’ve asked for.'}
        actions={errors.requests && <Button variant="outline" onClick={loadFallback} loading={refreshing}>Refresh</Button>}
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Tabs
          layoutId="requests-tabs"
          label="Requests"
          value={tab}
          onChange={(next) => { setParams(next === 'received' ? {} : { tab: next }, { replace: true }); setStatus('all'); }}
          tabs={[
            { id: 'received', label: 'Received', count: waiting('received').length },
            { id: 'sent', label: 'Sent', count: waiting('sent').length },
            { id: 'swapping', label: 'Swapping with', count: buckets.swapping.length },
          ]}
        />
        <div className="relative lg:w-80">
          <Search size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or skill" className="field pl-11" aria-label="Search requests" />
        </div>
      </div>

      {tab !== 'swapping' && buckets[tab].length > 0 && (
        <label className="mt-2 flex w-fit items-center text-base text-muted">
          Show
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="min-h-11 cursor-pointer rounded-lg bg-page pl-1.5 pr-1 font-semibold text-ink">
            {STATUSES.map(([id, label]) => (
              <option key={id} value={id}>{label} ({id === 'all' ? buckets[tab].length : buckets[tab].filter((r) => r.status === id).length})</option>
            ))}
          </select>
        </label>
      )}

      {!ready.requests && !fallback ? (
        <div className="match-list mt-4 border-t border-line"><MatchRowSkeleton /><MatchRowSkeleton /></div>
      ) : list.length === 0 ? (
        <EmptyState title={title} description={description} action={!filtered && <Link to="/discover" className={buttonClass({ size: 'lg' })}>Find someone to swap with</Link>} />
      ) : (
        <ul className="match-list mt-4 border-t border-line">
          {list.map((r) => (
            <RequestRow
              key={r.id}
              request={saidYes.includes(r.id) ? { ...r, status: 'accepted' } : r}
              uid={uid}
              avatar={students.find((s) => s.uid === swapFromMySide(r, uid).id)?.avatar}
              busy={busyId === r.id}
              justSaidYes={saidYes.includes(r.id)}
              onAnswer={answer}
              onWithdraw={withdraw}
              onSchedule={(req) => setScheduleFor(req.id)}
            />
          ))}
        </ul>
      )}

      <ScheduleSessionModal open={Boolean(scheduleFor)} initialRequestId={scheduleFor} onClose={() => setScheduleFor(null)} />
    </div>
  );
};

export default RequestsPage;
