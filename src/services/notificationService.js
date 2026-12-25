/**
 * Skill Swap - In-app notifications (Sprint 10)
 * Collection: notifications/{id} — readable and updatable only by the recipient.
 */

import { db } from './firebase.js';
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';

/** The icon beside each kind of notification. */
export const NOTIFICATION_ICONS = {
  swap_request: 'ArrowLeftRight',
  swap_accepted: 'Handshake',
  swap_declined: 'XCircle',
  swap_cancelled: { icon: 'Undo2', tone: 'slate' },
  session_proposed: 'CalendarPlus',
  session_confirmed: 'CalendarCheck',
  session_declined: 'CalendarX',
  session_cancelled: 'CalendarX',
  session_completed: 'PartyPopper',
  review_received: 'Star',
  message: 'MessageCircle',
};

/**
 * Creates a notification for another student. Fire-and-forget: a failed
 * notification must never block the action that triggered it.
 */
export const notify = async ({ recipientId, actorId, actorName = '', type, title, body = '', link = '/dashboard' }) => {
  if (!db || !recipientId || !actorId || recipientId === actorId) return null;
  if (/^mcc-\d+$/.test(recipientId)) return null; // bundled demo profiles have no inbox
  try {
    const ref = await addDoc(collection(db, 'notifications'), {
      recipientId,
      actorId,
      actorName: String(actorName).slice(0, 100),
      type,
      title: String(title).slice(0, 120),
      body: String(body).slice(0, 300),
      link,
      read: false,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    console.warn('Notification not delivered:', err?.message);
    return null;
  }
};

/**
 * Live list of the student's notifications, newest first.
 * @returns {() => void} unsubscribe
 */
export const subscribeToNotifications = (uid, onData, onError) => {
  if (!db || !uid) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'notifications'), where('recipientId', '==', uid)),
    { includeMetadataChanges: true },
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
      list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      onData(list, { fromCache: snap.metadata.fromCache });
    },
    (err) => onError?.(err)
  );
};

export const markNotificationRead = async (id, read = true) => {
  if (!db || !id) return;
  await updateDoc(doc(db, 'notifications', id), { read });
};

export const markAllNotificationsRead = async (notifications = []) => {
  if (!db) return;
  const unread = notifications.filter((n) => !n.read).slice(0, 450);
  if (!unread.length) return;
  const batch = writeBatch(db);
  unread.forEach((n) => batch.update(doc(db, 'notifications', n.id), { read: true }));
  await batch.commit();
};

export const deleteNotification = async (id) => {
  if (!db || !id) return;
  await deleteDoc(doc(db, 'notifications', id));
};

export const clearNotifications = async (notifications = []) => {
  if (!db || !notifications.length) return;
  const batch = writeBatch(db);
  notifications.slice(0, 450).forEach((n) => batch.delete(doc(db, 'notifications', n.id)));
  await batch.commit();
};
