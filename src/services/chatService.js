/**
 * Skill Swap - Real-time chat between swap partners (Sprint 9)
 *
 * conversations/{swapRequestId}            one thread per accepted swap
 * conversations/{swapRequestId}/messages   immutable message log
 */

import { db } from './firebase.js';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  query,
  where,
  orderBy,
  limitToLast,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  updateDoc,
} from 'firebase/firestore';
import { buildConversationDoc, mapFirestoreError } from './firestoreService.js';
import { toMillis } from '../utils/format.js';
import { isConversationUnread } from '../utils/chat.js';

export const MAX_MESSAGE_LENGTH = 2000;

export { isConversationUnread };

/**
 * Live list of my conversations, most recent activity first.
 * @returns {() => void} unsubscribe
 */
export const subscribeToConversations = (uid, onData, onError) => {
  if (!db || !uid) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'conversations'), where('participants', 'array-contains', uid)),
    { includeMetadataChanges: true },
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
      list.sort((a, b) => (toMillis(b.lastMessageAt) || toMillis(b.createdAt)) - (toMillis(a.lastMessageAt) || toMillis(a.createdAt)));
      onData(list, { fromCache: snap.metadata.fromCache });
    },
    (err) => onError?.(err)
  );
};

/**
 * Live message stream for one conversation (latest 300 messages).
 */
export const subscribeToMessages = (conversationId, onData, onError) => {
  if (!db || !conversationId) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc'), limitToLast(300)),
    { includeMetadataChanges: true },
    (snap) => {
      onData(snap.docs.map((d) => ({
        id: d.id,
        ...d.data({ serverTimestamps: 'estimate' }),
        pending: d.metadata.hasPendingWrites,
      })), { fromCache: snap.metadata.fromCache });
    },
    (err) => onError?.(err)
  );
};

/**
 * Opens the chat thread for an accepted swap if it doesn't exist yet
 * (covers swaps accepted before chat existed).
 */
export const ensureConversation = async (request) => {
  if (!db || !request?.id) throw new Error('Missing swap request.');
  const ref = doc(db, 'conversations', request.id);
  const snap = await getDoc(ref);
  if (snap.exists()) return { id: snap.id, ...snap.data() };
  if (request.status !== 'accepted') throw new Error('Chat opens once the swap request is accepted.');
  try {
    await setDoc(ref, buildConversationDoc(request.id, request));
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }
  return { id: request.id, ...buildConversationDoc(request.id, request) };
};

/**
 * Sends a message and updates the thread preview atomically.
 */
export const sendMessage = async (conversationId, senderId, rawText) => {
  const text = String(rawText || '').trim();
  if (!db || !conversationId || !senderId) throw new Error('You must be signed in to send messages.');
  if (!text) throw new Error('Message cannot be empty.');
  if (text.length > MAX_MESSAGE_LENGTH) throw new Error(`Messages are limited to ${MAX_MESSAGE_LENGTH} characters.`);

  const convRef = doc(db, 'conversations', conversationId);
  const msgRef = doc(collection(db, 'conversations', conversationId, 'messages'));
  const batch = writeBatch(db);
  batch.set(msgRef, { senderId, text, createdAt: serverTimestamp() });
  batch.update(convRef, {
    lastMessage: text.slice(0, 500),
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderId,
    [`lastReadAt.${senderId}`]: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }
  return msgRef.id;
};

/**
 * Updates my read receipt on a conversation.
 */
export const markConversationRead = async (conversationId, uid) => {
  if (!db || !conversationId || !uid) return;
  try {
    await updateDoc(doc(db, 'conversations', conversationId), {
      [`lastReadAt.${uid}`]: serverTimestamp(),
    });
  } catch (err) {
    // Non-critical
  }
};

