import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../ui/Avatar';
import Button from '../common/Button';
import { buttonClass } from '../common/buttonStyles';
import SwapSlip, { SlipSkeleton } from '../swap/SwapSlip';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { updateSwapRequestStatus } from '../../services/firestoreService';
import { dayAndTime, firstName, formatLength, timeAgo, toMillis } from '../../utils/format';
import { otherParticipantId, otherParticipantName } from '../../utils/sessions';

const skillsOr = (chosen, all) => (chosen?.length ? chosen : all || []);

/** A swap someone asked you for. Saying yes closes the slip. */
const RequestItem = ({ request, avatar, accepted, busy, onAnswer }) => {
  const them = firstName(request.senderName);
  const hello = useRef(null);
  useEffect(() => {
    // The Accept button is gone, so hand the keyboard to what comes next.
    if (accepted) hello.current?.focus({ preventScroll: true });
  }, [accepted]);
  return (
    <li className="border-b border-line py-6">
      <div className="flex items-center gap-3">
        <Avatar name={request.senderName} uid={request.senderId} avatarId={avatar} size="md" />
        <p className="min-w-0 text-lg leading-snug">
          <Link to={`/student/${request.senderId}`} className="-my-2.5 inline-block py-2.5 font-bold hover:underline hover:decoration-2 hover:underline-offset-4">{request.senderName}</Link>
          {accepted ? ' is swapping with you' : ' wants to swap'}
          {!accepted && <span className="block text-base text-muted">Asked {timeAgo(request.createdAt)}</span>}
        </p>
      </div>
      <SwapSlip
        className="mt-4"
        them={them}
        get={skillsOr(request.offeredSkills, request.senderSkillsToTeach)}
        give={skillsOr(request.requestedSkills, request.receiverSkillsToTeach)}
        getHint={`${them} didn’t pick a skill to teach`}
        giveHint={`${them} didn’t pick a skill to learn`}
        fill="solid"
        size="lg"
        joined={accepted}
      />
      {request.message && !accepted && <p className="mt-4 max-w-2xl text-lg leading-snug [overflow-wrap:anywhere]">“{request.message}”</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2" role={accepted ? 'status' : undefined}>
        {accepted ? (
          <>
            <Link ref={hello} to={`/messages/${request.id}`} className={buttonClass()}>Say hello</Link>
            <p className="px-1 text-base text-muted">You can chat now, and pick a time to meet.</p>
          </>
        ) : (
          <>
            <Button onClick={() => onAnswer(request, 'accepted')} disabled={busy} aria-label={`Accept ${them}’s request`}>Accept</Button>
            <Button variant="outline" onClick={() => onAnswer(request, 'rejected')} disabled={busy} aria-label={`Decline ${them}’s request`}>Decline</Button>
          </>
        )}
      </div>
    </li>
  );
};

const SmallItem = ({ name, uid, avatar, title, detail, action }) => (
  <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line py-4">
    <Avatar name={name} uid={uid} avatarId={avatar} size="md" />
    <div className="min-w-0 flex-1 basis-52">
      <p className="text-lg font-semibold leading-snug">{title}</p>
      <p className="line-clamp-2 text-base leading-snug text-muted">{detail}</p>
    </div>
    {action}
  </li>
);

const outline = buttonClass({ variant: 'outline' });

const Shell = ({ className, children }) => (
  <section aria-labelledby="waiting" className={className}>
    <h2 id="waiting" className="mb-4 text-2xl font-bold sm:text-3xl">Waiting for you</h2>
    {children}
  </section>
);

/** Everything that needs an answer from you, most personal first. Nothing waiting, nothing shown. */
const Waiting = ({ onReview, className }) => {
  const toast = useToast();
  const { pendingIncoming, sessionGroups, sessionsToReview, unreadConversations, students, uid, ready } = useAppData();
  const avatarOf = (id) => students.find((s) => s.uid === id)?.avatar;
  const [busyId, setBusyId] = useState(null);
  const [accepted, setAccepted] = useState([]);

  const answer = async (request, status) => {
    setBusyId(request.id);
    const yes = status === 'accepted';
    if (yes) setAccepted((list) => [...list, request]);
    try {
      await updateSwapRequestStatus(request.id, status, uid);
      if (!yes) toast.info(`You declined ${firstName(request.senderName)}’s request`);
    } catch (err) {
      if (yes) setAccepted((list) => list.filter((r) => r.id !== request.id));
      toast.error('Couldn’t save your answer', { description: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const small = [
    ...sessionGroups.needsResponse.map((s) => ({
      s,
      title: (p) => `${p} suggested a time for ${s.skill}`,
      action: <Link to="/sessions" className={outline}>Answer</Link>,
    })),
    ...sessionGroups.toComplete.map((s) => ({
      s,
      title: (p) => ((s.completedBy || []).length ? `${p} says your ${s.skill} session is done` : `Did you and ${p} meet for ${s.skill}?`),
      action: <Link to="/sessions" className={outline}>{(s.completedBy || []).length ? 'Confirm' : 'Mark as done'}</Link>,
    })),
    ...sessionsToReview.map((s) => ({
      s,
      title: (p) => `How was ${s.skill} with ${p}?`,
      action: <Button variant="outline" onClick={() => onReview(s)}>Write a review</Button>,
    })),
  ].map(({ s, title, action }) => {
    const name = otherParticipantName(s, uid);
    return (
      <SmallItem
        key={s.id}
        name={name}
        uid={otherParticipantId(s, uid)}
        avatar={avatarOf(otherParticipantId(s, uid))}
        title={title(firstName(name))}
        detail={`${dayAndTime(s.scheduledAt)}, for ${formatLength(s.durationMinutes)}`}
        action={action}
      />
    );
  });

  const chats = unreadConversations.map((c) => {
    const name = otherParticipantName(c, uid);
    return (
      <SmallItem
        key={c.id}
        name={name}
        uid={otherParticipantId(c, uid)}
        avatar={avatarOf(otherParticipantId(c, uid))}
        title={`${firstName(name)} sent you a message`}
        detail={c.lastMessage}
        action={<Link to={`/messages/${c.id}`} className={outline}>Reply</Link>}
      />
    );
  });

  if (!ready.requests || !ready.sessions) {
    return (
      <Shell className={className}>
        <div className="space-y-4 border-t border-line py-6" aria-busy="true">
          <span className="skeleton block h-6 w-56" />
          <SlipSkeleton />
        </div>
      </Shell>
    );
  }

  // An accepted request keeps its place in the list until you leave the page.
  const isAccepted = (r) => accepted.some((a) => a.id === r.id);
  const waiting = pendingIncoming.filter((r) => !isAccepted(r));
  const requests = [...accepted, ...waiting].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)).slice(0, 3 + accepted.length);
  const rest = [...small, ...chats];
  if (!requests.length && !rest.length) return null;

  return (
    <Shell className={className}>
      <ul className="border-t border-line">
        {requests.map((r) => <RequestItem key={r.id} request={r} avatar={avatarOf(r.senderId)} accepted={isAccepted(r)} busy={busyId === r.id} onAnswer={answer} />)}
        {rest.slice(0, 5)}
      </ul>
      {waiting.length > 3 && <Link to="/requests" className="text-link mt-3 inline-flex min-h-11 items-center">See all {waiting.length} requests</Link>}
    </Shell>
  );
};

export default Waiting;
