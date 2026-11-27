/**
 * Skill Swap - Study session scheduling (Sprint 9)
 * Collection: sessions/{sessionId}
 *
 *   proposed  -> confirmed | declined   (invitee)
 *   proposed  -> cancelled              (proposer)
 *   confirmed -> cancelled              (either participant)
 *   confirmed -> confirmed (1/2)        (first participant marks complete after start time)
 *   confirmed -> completed (2/2)        (second participant marks complete after start time)
 */

import { db } from './firebase.js';
import {
  collection,
  doc,
  addDoc,
  getDoc,
  updateDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { mapFirestoreError } from './firestoreService.js';
import { notify } from './notificationService.js';
import { formatDateTime, toDate } from '../utils/format.js';
import { otherParticipantId } from '../utils/sessions.js';

/**
 * Live list of my sessions.
 * @returns {() => void} unsubscribe
 */
export const subscribeToSessions = (uid, onData, onError) => {
  if (!db || !uid) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'sessions'), where('participants', 'array-contains', uid)),
    { includeMetadataChanges: true },
    (snap) => onData(
      snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })),
      { fromCache: snap.metadata.fromCache }
    ),
    (err) => onError?.(err)
  );
};

/**
 * Validates and creates a session proposal.
 *
 * @param {object} params
 * @param {object} params.request      the accepted swap request
 * @param {object} params.me           { uid, fullName }
 * @param {string} params.skill
 * @param {Date|string} params.scheduledAt
 * @param {number} params.durationMinutes
 * @param {'in-person'|'online'} params.mode
 * @param {string} [params.venue]
 * @param {string} [params.meetingLink]
 * @param {string} [params.notes]
 */
export const proposeSession = async ({ request, me, skill, scheduledAt, durationMinutes, mode, venue = '', meetingLink = '', notes = '' }) => {
  if (!db) throw new Error('Database is not initialized.');
  if (!request?.id || request.status !== 'accepted') throw new Error('Sessions can only be scheduled with an accepted swap partner.');
  if (!me?.uid || ![request.senderId, request.receiverId].includes(me.uid)) throw new Error('You are not part of this swap.');

  const cleanSkill = String(skill || '').trim();
  if (!cleanSkill) throw new Error('Choose which skill this session is about.');

  const when = toDate(scheduledAt);
  if (!when) throw new Error('Pick a valid date and time.');
  if (when.getTime() < Date.now() - 5 * 60000) throw new Error('Sessions must be scheduled in the future.');

  const duration = Number(durationMinutes);
  if (!Number.isInteger(duration) || duration < 15 || duration > 480) throw new Error('Duration must be between 15 minutes and 8 hours.');
  if (mode !== 'in-person' && mode !== 'online') throw new Error('Choose in-person or online.');
  if (mode === 'in-person' && !String(venue).trim()) throw new Error('Choose a campus venue.');
  if (mode === 'online' && meetingLink && !/^https?:\/\//i.test(meetingLink.trim())) throw new Error('Meeting links must start with http:// or https://');

  const partnerId = me.uid === request.senderId ? request.receiverId : request.senderId;
  const partnerName = me.uid === request.senderId ? request.receiverName : request.senderName;

  const payload = {
    swapRequestId: request.id,
    participants: [request.senderId, request.receiverId],
    participantNames: {
      [request.senderId]: request.senderName,
      [request.receiverId]: request.receiverName,
    },
    proposedBy: me.uid,
    proposedTo: partnerId,
    skill: cleanSkill.slice(0, 100),
    scheduledAt: Timestamp.fromDate(when),
    durationMinutes: duration,
    mode,
    venue: mode === 'online' ? 'Online' : String(venue).trim().slice(0, 200),
    meetingLink: mode === 'online' ? String(meetingLink).trim().slice(0, 300) : '',
    notes: String(notes).trim().slice(0, 1000),
    status: 'proposed',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'sessions'), payload);
    notify({
      recipientId: partnerId,
      actorId: me.uid,
      actorName: me.fullName,
      type: 'session_proposed',
      title: `${me.fullName} proposed a ${cleanSkill} session`,
      body: `${formatDateTime(when)} · ${payload.venue}`,
      link: '/sessions',
    });
    return { id: ref.id, ...payload, partnerName };
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }
};

const STATUS_COPY = {
  confirmed: { type: 'session_confirmed', title: (n, s) => `${n} confirmed your ${s} session`, body: 'It\'s on the calendar — see you there!' },
  declined: { type: 'session_declined', title: (n, s) => `${n} can't make the ${s} session`, body: 'Try proposing a different time.' },
  cancelled: { type: 'session_cancelled', title: (n, s) => `${n} cancelled the ${s} session`, body: 'You can propose a new time from Sessions.' },
  completed: { type: 'session_completed', title: (n, s) => `${n} confirmed your ${s} session complete`, body: 'Both of you confirmed — leave a quick review to earn XP.' },
  completed_pending: { type: 'session_completed', title: (n, s) => `${n} marked your ${s} session complete`, body: 'Press "Mark complete" on Sessions to approve completion.' },
};

/**
 * Moves a session through its lifecycle. For 'completed', both participants
 * must press "Mark complete" before the session status becomes 'completed'.
 */
export const updateSessionStatus = async (sessionId, nextStatus, me) => {
  if (!db || !sessionId || !me?.uid) throw new Error('Invalid session.');
  const ref = doc(db, 'sessions', sessionId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Session not found.');
  const session = { id: snap.id, ...snap.data() };

  if (!session.participants.includes(me.uid)) throw new Error('You are not part of this session.');

  const from = session.status;
  const allowed =
    (from === 'proposed' && ['confirmed', 'declined'].includes(nextStatus) && me.uid === session.proposedTo) ||
    (from === 'proposed' && nextStatus === 'cancelled' && me.uid === session.proposedBy) ||
    (from === 'confirmed' && nextStatus === 'cancelled') ||
    (from === 'confirmed' && nextStatus === 'completed');

  if (!allowed) throw new Error(`A ${from} session can't be marked ${nextStatus} by you.`);
  if (nextStatus === 'completed' && (toDate(session.scheduledAt)?.getTime() || 0) > Date.now()) {
    throw new Error('You can mark a session complete once it has started.');
  }

  let effectiveStatus = nextStatus;
  const update = { updatedAt: serverTimestamp() };

  if (nextStatus === 'completed') {
    const existing = Array.isArray(session.completedBy) ? session.completedBy : [];
    if (existing.includes(me.uid)) {
      throw new Error('You already marked this session complete — waiting for your partner.');
    }
    const nextCompletedBy = [...new Set([...existing, me.uid])];
    const bothCompleted = session.participants.every((p) => nextCompletedBy.includes(p));
    effectiveStatus = bothCompleted ? 'completed' : 'confirmed';
    update.status = effectiveStatus;
    update.completedBy = nextCompletedBy;
    if (bothCompleted) {
      update.completedAt = serverTimestamp();
    }
  } else {
    update.status = nextStatus;
    if (nextStatus === 'cancelled') update.cancelledBy = me.uid;
  }

  try {
    await updateDoc(ref, update);
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }

  const copyKey = nextStatus === 'completed' && effectiveStatus !== 'completed' ? 'completed_pending' : effectiveStatus;
  const copy = STATUS_COPY[copyKey];
  if (copy) {
    notify({
      recipientId: otherParticipantId(session, me.uid),
      actorId: me.uid,
      actorName: me.fullName,
      type: copy.type,
      title: copy.title(me.fullName, session.skill),
      body: copy.body,
      link: '/sessions',
    });
  }
  return { ...session, ...update, status: effectiveStatus };
};
