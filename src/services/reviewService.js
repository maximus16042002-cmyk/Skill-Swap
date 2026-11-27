/**
 * Skill Swap - Peer reviews & reputation (Sprint 10)
 * Collection: reviews/{sessionId}_{reviewerUid}
 */

import { db } from './firebase.js';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { mapFirestoreError } from './firestoreService.js';
import { notify } from './notificationService.js';
import { otherParticipantId, otherParticipantName } from '../utils/sessions.js';

export const REVIEW_TAGS = [
  'Patient teacher',
  'Well prepared',
  'Explains clearly',
  'Punctual',
  'Fun to learn with',
  'Great resources',
  'Gave useful feedback',
];

export const reviewIdFor = (sessionId, reviewerId) => `${sessionId}_${reviewerId}`;

/**
 * Live stream of all campus reviews (public reputation data).
 * @returns {() => void} unsubscribe
 */
export const subscribeToReviews = (onData, onError) => {
  if (!db) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'reviews'),
    { includeMetadataChanges: true },
    (snap) => onData(
      snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })),
      { fromCache: snap.metadata.fromCache }
    ),
    (err) => onError?.(err)
  );
};

/**
 * Submits a review for the other participant of a completed session.
 */
export const submitReview = async ({ session, me, rating, comment = '', tags = [] }) => {
  if (!db) throw new Error('Database is not initialized.');
  if (!session?.id || session.status !== 'completed') throw new Error('You can review a session once it is completed.');
  if (!me?.uid || !session.participants?.includes(me.uid)) throw new Error('You were not part of this session.');

  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Error('Choose a rating from 1 to 5 stars.');

  const revieweeId = otherParticipantId(session, me.uid);
  const revieweeName = otherParticipantName(session, me.uid);
  const id = reviewIdFor(session.id, me.uid);

  const existing = await getDoc(doc(db, 'reviews', id)).catch(() => null);
  if (existing?.exists()) throw new Error('You have already reviewed this session.');

  const payload = {
    sessionId: session.id,
    reviewerId: me.uid,
    reviewerName: (me.fullName || 'Mount Carmel Student').slice(0, 100),
    revieweeId,
    revieweeName: (revieweeName || 'Mount Carmel Student').slice(0, 100),
    rating: stars,
    comment: String(comment).trim().slice(0, 1000),
    skill: String(session.skill || '').slice(0, 100),
    tags: (Array.isArray(tags) ? tags : []).slice(0, 5),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', id), payload);
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }

  notify({
    recipientId: revieweeId,
    actorId: me.uid,
    actorName: payload.reviewerName,
    type: 'review_received',
    title: `${payload.reviewerName} rated your session ${'★'.repeat(stars)}`,
    body: payload.comment ? `“${payload.comment.slice(0, 120)}”` : `For your ${payload.skill} session.`,
    link: `/student/${revieweeId}`,
  });

  return { id, ...payload };
};
