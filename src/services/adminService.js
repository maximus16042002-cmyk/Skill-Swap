/**
 * Skill Swap - Administrator data access (Sprint 12)
 *
 * Live mode: the signed-in Firebase user is on the admins/{uid} allow-list, so
 * the security rules let them audit users, requests, sessions and reviews
 * (never private chat messages) and moderate reviews.
 *
 * Demo mode: the legacy demo password session — no Firebase admin rights, so
 * it shows bundled demo data and overrides stay in this browser only.
 */

import { db } from './firebase.js';
import { collection, getDocs, doc, deleteDoc } from 'firebase/firestore';
import {
  adminGetAllSwapRequests,
  adminGetAllStudents,
  mapFirestoreError,
} from './firestoreService.js';

const readAll = async (name) => {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * @param {{ live: boolean }} options
 * @returns {Promise<{ students: object[], requests: object[], sessions: object[], reviews: object[], live: boolean }>}
 */
export const loadAdminData = async ({ live }) => {
  if (live && db) {
    const [users, requests, sessions, reviews] = await Promise.all([
      readAll('users'),
      readAll('swapRequests'),
      readAll('sessions'),
      readAll('reviews'),
    ]);
    return {
      students: users.map((u) => ({ ...u, uid: u.uid || u.id })).filter((u) => !String(u.email || '').startsWith('admin@')),
      requests,
      sessions,
      reviews,
      live: true,
    };
  }
  const [students, requests] = await Promise.all([adminGetAllStudents(), adminGetAllSwapRequests()]);
  return { students, requests, sessions: [], reviews: [], live: false };
};

/** Removes an abusive review (allowed for allow-listed admins by the rules). */
export const adminDeleteReview = async (reviewId) => {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }
};
