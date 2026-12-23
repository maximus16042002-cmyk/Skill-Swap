/**
 * Skill Swap - Campus announcements (Sprint 12)
 * Written by administrators (admins/{uid} allow-list), read by every student.
 */

import { db } from './firebase.js';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { mapFirestoreError } from './firestoreService.js';

/** Stored as `tone`. Students see the name when it isn't everyday news. */
export const ANNOUNCEMENT_KINDS = { info: 'Everyday', success: 'Good news', warning: 'Important' };

export const subscribeToAnnouncements = (onData, onError, max = 5) => {
  if (!db) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(max)),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))),
    (err) => onError?.(err)
  );
};

export const publishAnnouncement = async ({ title, body, tone = 'info', authorName = 'Administrator' }) => {
  if (!db) throw new Error('Database is not initialized.');
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) throw new Error('Announcement title is required.');
  try {
    const ref = await addDoc(collection(db, 'announcements'), {
      title: cleanTitle.slice(0, 120),
      body: String(body || '').trim().slice(0, 600),
      tone: ANNOUNCEMENT_KINDS[tone] ? tone : 'info',
      authorName: String(authorName).slice(0, 100),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }
};

export const deleteAnnouncement = async (id) => {
  if (!db || !id) return;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }
};

/**
 * True when the signed-in Firebase user is on the admins/{uid} allow-list.
 */
export const checkIsFirestoreAdmin = async (uid) => {
  if (!db || !uid) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (err) {
    return false;
  }
};
