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

export const NOTIFICATION_TYPES = {
  swap_request: { icon: 'ArrowLeftRight', tone: 'brand' },
  swap_accepted: { icon: 'Handshake', tone: 'emerald' },
  swap_declined: { icon: 'XCircle', tone: 'rose' },
  swap_cancelled: { icon: 'Undo2', tone: 'slate' },
  session_proposed: { icon: 'CalendarPlus', tone: 'brand' },
  session_confirmed: { icon: 'CalendarCheck', tone: 'emerald' },
  session_declined: { icon: 'CalendarX', tone: 'rose' },
  session_cancelled: { icon: 'CalendarX', tone: 'slate' },
  session_completed: { icon: 'PartyPopper', tone: 'gold' },
  review_received: { icon: 'Star', tone: 'gold' },
  message: { icon: 'MessageCircle', tone: 'brand' },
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
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
      list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      onData(list);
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
