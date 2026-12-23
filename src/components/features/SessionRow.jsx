import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ban, CalendarPlus, ChevronDown, Download, MessageCircle } from 'lucide-react';
import Avatar from '../ui/Avatar';
import Menu, { MenuItem } from '../ui/Menu';
import Button from '../common/Button';
import { buttonClass } from '../common/buttonStyles';
import { SwapArrow } from '../swap/SwapSlip';
import StudyRoomModal from './StudyRoomModal';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { updateSessionStatus } from '../../services/sessionService';
import { canSkipTime, skipSessionToStart } from '../../services/demoService';
import {
  buildIcs, callLink, googleCalendarUrl, hasPartnerCompletedSession, hasSessionStarted, hasUserCompletedSession,
  isJitsiLink, isUnanswered, otherParticipantId, otherParticipantName, whoTeaches,
} from '../../utils/sessions';
import { dayLabel, firstName, formatLength, formatTime, inSentence, toDate } from '../../utils/format';
import { celebrate } from '../../utils/celebrate';

const downloadIcs = (session, uid) => {
  const blob = new Blob([buildIcs(session, uid)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `skill-swap-${String(session.skill).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const NAME_LINK = 'font-semibold text-ink hover:underline hover:decoration-2 hover:underline-offset-4';

/** One session: when and with whom, who teaches, where, and what to do next. */
const SessionRow = ({ session, onReview, heading: Heading = 'h3' }) => {
  const { uid, me, requests, reviewedSessionIds, students } = useAppData();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);

  const { status, skill } = session;
  const start = toDate(session.scheduledAt);
  const partnerId = otherParticipantId(session, uid);
  const partnerName = otherParticipantName(session, uid);
  const them = firstName(partnerName);
  const teacher = whoTeaches(session, { ...me, uid }, requests);
  const invited = session.proposedTo === uid;
  const started = hasSessionStarted(session);
  const iSaidDone = hasUserCompletedSession(session, uid);
  const theySaidDone = hasPartnerCompletedSession(session, uid);
  const reviewed = reviewedSessionIds.has(session.id);
  const past = status === 'completed';
  const upcoming = status === 'confirmed' && !started;
  const place = session.mode === 'online' ? 'Online call' : String(session.venue || '').replace(' — ', ', ');

  const run = async (save, failed) => {
    setBusy(true);
    try {
      await save();
    } catch (err) {
      toast.error(failed, { description: err.message });
    } finally {
      setBusy(false);
    }
  };

  const change = (next, message) => run(async () => {
    const updated = await updateSessionStatus(session.id, next, { uid, fullName: me?.fullName });
    if (next !== 'completed') {
      toast.success(message);
    } else if (updated?.status === 'completed') {
      celebrate();
      toast.celebrate(`${skill} with ${them} is done`, { description: 'You both said so. You can review each other now.' });
    } else {
      toast.success('Marked as done', { description: `${them} has to do the same.` });
    }
  }, 'Couldn’t save that');

  const skipAhead = () => run(async () => {
    await skipSessionToStart(session.id);
    toast.success('Skipped to the start of the session', { description: 'Demo only. Both students can now mark it as done.' });
  }, 'Couldn’t skip ahead');

  if (status === 'declined' || status === 'cancelled' || isUnanswered(session)) {
    const ending = { declined: 'Declined', cancelled: 'Cancelled', proposed: 'Not confirmed in time' }[status];
    return (
      <li className="border-b border-line py-4">
        <p className="text-lg font-semibold leading-snug">{skill} with {partnerName}</p>
        <p className="text-base text-muted">{ending}. It was planned for {inSentence(dayLabel(start))}, {formatTime(start)}.</p>
      </li>
    );
  }

  const note = {
    proposed: invited ? `${them} suggested this time.` : `Waiting for ${them} to confirm.`,
    confirmed: iSaidDone ? `You marked it as done. Waiting for ${them}.` : theySaidDone ? `${them} says it’s done.` : '',
    completed: reviewed ? 'You wrote a review.' : '',
  }[status];

  const online = session.mode === 'online' && status === 'confirmed' && !iSaidDone;
  const link = callLink(session, uid);
  const canFinish = status === 'confirmed' && started && !iSaidDone;
  const joinLook = buttonClass({ variant: canFinish ? 'outline' : 'primary' });

  return (
    <li className="match-row match-row-tall border-b border-line py-6">
      <div className="flex items-start gap-3 [grid-area:who]">
        <Avatar name={partnerName} uid={partnerId} avatarId={students.find((s) => s.uid === partnerId)?.avatar} size="md" />
        <div className="min-w-0">
          <Heading className="text-xl font-bold leading-tight"><span className="whitespace-nowrap">{dayLabel(start)},</span> <span className="whitespace-nowrap">{formatTime(start)}</span></Heading>
          <p className="mt-0.5 text-base leading-snug text-muted">
            {formatLength(session.durationMinutes)} with <Link to={`/student/${partnerId}`} className={`-my-3 inline-block py-3 [overflow-wrap:anywhere] ${NAME_LINK}`}>{partnerName}</Link>
          </p>
        </div>
      </div>

      {teacher ? (
        <SwapArrow
          className="self-start [grid-area:slip]"
          side={teacher === 'them' ? 'get' : 'give'}
          fill={status === 'confirmed' ? 'solid' : 'soft'}
          who={teacher === 'them' ? `${them} ${past ? 'taught' : 'teaches'} you` : `You ${past ? 'taught' : 'teach'} ${them}`}
          what={skill}
        />
      ) : <p className="self-start text-xl font-bold [grid-area:slip]">{skill}</p>}

      <div className="text-base text-muted [grid-area:days]">
        <p><span className="text-ink">{place}</span>{place && '. '}{note}</p>
        {session.notes && <p className="line-clamp-2 [overflow-wrap:anywhere]">“{session.notes}”</p>}
      </div>

      <div className="match-act flex-wrap">
        {status === 'proposed' && invited && (
          <>
            <Button disabled={busy} onClick={() => change('confirmed', `See you ${inSentence(dayLabel(start))}`)} aria-label={`Confirm ${skill} with ${them}`}>Confirm</Button>
            <Button variant="outline" disabled={busy} onClick={() => change('declined', `You declined. ${them} can suggest another time.`)} aria-label={`Decline ${skill} with ${them}`}>Decline</Button>
          </>
        )}
        {status === 'proposed' && !invited && (
          <Button variant="outline" disabled={busy} onClick={() => change('cancelled', 'You took your suggestion back')}>Withdraw</Button>
        )}
        {canFinish && (
          <Button disabled={busy} onClick={() => change('completed')} aria-label={`Mark as done: ${skill} with ${them}`}>Mark as done</Button>
        )}
        {online && (isJitsiLink(link)
          ? <Button variant={canFinish ? 'outline' : 'primary'} onClick={() => setRoomOpen(true)}>Join the call</Button>
          : <a href={link} target="_blank" rel="noopener noreferrer" className={joinLook}>Join the call</a>)}
        {past && !reviewed && onReview && <Button onClick={() => onReview(session)}>Write a review</Button>}

        {status === 'confirmed' ? (
          <Menu
            label={`More for ${skill} with ${them}`}
            trigger={({ open, toggle }) => (
              <Button variant="outline" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={`More for ${skill} with ${them}`} className="w-full">More <ChevronDown size={18} aria-hidden="true" /></Button>
            )}
          >
            <MenuItem icon={MessageCircle} onClick={() => navigate(`/messages/${session.swapRequestId}`)}>Message {them}</MenuItem>
            <MenuItem icon={CalendarPlus} onClick={() => window.open(googleCalendarUrl(session, uid), '_blank', 'noopener')}>Add to Google Calendar</MenuItem>
            <MenuItem icon={Download} onClick={() => downloadIcs(session, uid)}>Download for Outlook or Apple</MenuItem>
            {!iSaidDone && !theySaidDone && <MenuItem icon={Ban} danger onClick={() => change('cancelled', 'Session cancelled')}>Cancel session</MenuItem>}
          </Menu>
        ) : (
          <Link to={`/messages/${session.swapRequestId}`} className={buttonClass({ variant: past && (reviewed || !onReview) ? 'outline' : 'ghost' })}>Message</Link>
        )}
        {upcoming && canSkipTime && (
          <Button variant="ghost" disabled={busy} onClick={skipAhead} title="Demo only: moves this session's start to now so it can be marked as done">Skip (demo)</Button>
        )}
      </div>

      {roomOpen && <StudyRoomModal open onClose={() => setRoomOpen(false)} session={session} uid={uid} />}
    </li>
  );
};

export default SessionRow;
