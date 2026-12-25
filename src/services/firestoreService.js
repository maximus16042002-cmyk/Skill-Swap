/**
 * Skill Swap - Cloud Firestore Database Service
 * 
 * Manages persistent student profiles and skill inventories in Cloud Firestore:
 * - Document path: users/{uid}
 * - Normalized validation (trimming, case-insensitive duplicate prevention)
 * - Server timestamps
 * - Safe error handling
 */

import { db } from './firebase.js';
import {
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  addDoc,
  query,
  where,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  onSnapshot,
  runTransaction,
  writeBatch,
} from 'firebase/firestore';
import { SAMPLE_STUDENTS } from '../utils/constants.js';
import { calculateProfileCompletion } from '../utils/profile.js';
import { notify } from './notificationService.js';

export { calculateProfileCompletion };

/**
 * Formats a sample student object to match the Firestore user profile schema
 * @param {object} s 
 * @returns {object}
 */
const formatSampleStudent = (s) => ({
  uid: s.id,
  fullName: s.name,
  email: `${s.name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@mountcarmeluniversity.edu.in`,
  course: s.course,
  year: s.year,
  bio: s.bio,
  skillsToTeach: Array.isArray(s.teaches) ? s.teaches : [],
  skillsToLearn: Array.isArray(s.wants) ? s.wants : [],
  interests: s.category ? [s.category] : [],
  availability: {
    days: ['Monday', 'Wednesday', 'Friday'],
    preferredTime: s.availability || 'Library after class',
  },
  headline: s.department ? `${s.department}, ${s.category}` : '',
  createdAt: null,
  isDemo: true,
});

/**
 * Normalizes a string input by trimming whitespace
 * @param {string} str 
 * @returns {string}
 */
export const normalizeSkillName = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str.trim();
};

/**
 * Checks if an item already exists in an array case-insensitively
 * @param {string[]} list 
 * @param {string} item 
 * @returns {boolean}
 */
export const hasDuplicateCaseInsensitive = (list = [], item = '') => {
  const normalized = normalizeSkillName(item).toLowerCase();
  if (!normalized) return false;
  return list.some((existing) => normalizeSkillName(existing).toLowerCase() === normalized);
};

/**
 * Creates initial student profile document in Firestore: users/{uid}
 * 
 * @param {string} uid - Firebase Auth UID
 * @param {object} initialData - Full name, email, course, year
 * @returns {Promise<object>} Created profile document data
 */
export const createUserProfile = async (uid, initialData = {}) => {
  if (!db) {
    throw new Error('Cloud Firestore database is not initialized. Please verify your configuration.');
  }
  if (!uid) {
    throw new Error('User ID (UID) is required to initialize a profile.');
  }

  const userDocRef = doc(db, 'users', uid);

  const newProfile = {
    uid,
    fullName: (initialData.fullName || '').trim(),
    email: (initialData.email || '').trim().toLowerCase(),
    course: (initialData.course || 'BCA (Bachelor of Computer Applications)').trim(),
    year: (initialData.year || '3rd Year (Sem 5-6)').trim(),
    bio: (initialData.bio || '').trim(),
    interests: Array.isArray(initialData.interests) ? initialData.interests : [],
    skillsToTeach: Array.isArray(initialData.skillsToTeach) ? initialData.skillsToTeach : [],
    skillsToLearn: Array.isArray(initialData.skillsToLearn) ? initialData.skillsToLearn : [],
    availability: initialData.availability || {
      days: [],
      preferredTime: '',
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // A plain write goes out through the first open tab. Right after the email is verified, that tab
  // still has the old sign-in and is refused. A transaction is always sent by this tab itself.
  return runTransaction(db, async (transaction) => {
    // Idempotent guard: never overwrite or duplicate an existing student profile
    const existing = await transaction.get(userDocRef);
    if (existing.exists()) return existing.data();
    transaction.set(userDocRef, newProfile);
    return newProfile;
  });
};

/**
 * Retrieves student profile document from Firestore: users/{uid}
 * 
 * @param {string} uid - Firebase Auth UID
 * @param {boolean} [mustRead] - throw if it can't be read, which isn't the same as not having one
 * @returns {Promise<object|null>} Profile data or null if not found
 */
export const getUserProfile = async (uid, mustRead = false) => {
  if (!uid) return null;

  if (db) {
    try {
      const userDocRef = doc(db, 'users', uid);
      const docSnap = await getDoc(userDocRef);

      if (docSnap.exists()) {
        return docSnap.data();
      }
    } catch (error) {
      if (mustRead) throw new Error('Your profile couldn’t be loaded. Check your connection, then refresh the page.');
      console.warn('Notice fetching Firestore user profile, checking demo profiles:', error?.message);
    }
  }

  // Fallback to sample MCC demo student if matching ID (e.g. mcc-101, mcc-102)
  const sample = SAMPLE_STUDENTS.find((s) => s.id === uid);
  if (sample) {
    return formatSampleStudent(sample);
  }

  return null;
};

/**
 * Updates an existing student profile in Firestore: users/{uid}
 * Protects immutable fields (UID, email) and appends updatedAt server timestamp
 * 
 * @param {string} uid - Firebase Auth UID
 * @param {object} updateData - Fields to update
 * @returns {Promise<void>}
 */
export const updateUserProfile = async (uid, updateData = {}) => {
  if (!db || !uid) {
    throw new Error('Cannot update profile without database connection or valid UID.');
  }

  try {
    const userDocRef = doc(db, 'users', uid);

    // Sanitize update data - do not allow overwriting uid or email
    const safeData = { ...updateData };
    delete safeData.uid;
    delete safeData.email;
    delete safeData.createdAt;

    safeData.updatedAt = serverTimestamp();

    await updateDoc(userDocRef, safeData);
  } catch (error) {
    console.error('Error updating Firestore user profile:', error);
    throw new Error(mapFirestoreError(error));
  }
};

/**
 * Adds a teaching skill to the student's skillsToTeach array
 * Enforces non-empty string and case-insensitive uniqueness
 * 
 * @param {string} uid 
 * @param {string} rawSkill 
 * @returns {Promise<string>} Clean skill name added
 */
export const addTeachingSkill = async (uid, rawSkill) => {
  const clean = normalizeSkillName(rawSkill);
  if (!clean) {
    throw new Error('Skill name cannot be empty.');
  }

  // Fetch current skills to enforce case-insensitive uniqueness
  const currentProfile = await getUserProfile(uid);
  const currentSkills = currentProfile?.skillsToTeach || [];

  if (hasDuplicateCaseInsensitive(currentSkills, clean)) {
    throw new Error(`"${clean}" is already listed in your teaching skills.`);
  }

  const userDocRef = doc(db, 'users', uid);
  await updateDoc(userDocRef, {
    skillsToTeach: arrayUnion(clean),
    updatedAt: serverTimestamp(),
  });

  return clean;
};

/**
 * Removes a teaching skill from the student's skillsToTeach array
 * 
 * @param {string} uid 
 * @param {string} skillToRemove 
 * @returns {Promise<void>}
 */
export const removeTeachingSkill = async (uid, skillToRemove) => {
  const clean = normalizeSkillName(skillToRemove);
  if (!clean || !uid) return;

  const userDocRef = doc(db, 'users', uid);
  await updateDoc(userDocRef, {
    skillsToTeach: arrayRemove(skillToRemove),
    updatedAt: serverTimestamp(),
  });
};

/**
 * Adds a learning goal to the student's skillsToLearn array
 * Enforces non-empty string and case-insensitive uniqueness
 * 
 * @param {string} uid 
 * @param {string} rawSkill 
 * @returns {Promise<string>} Clean skill name added
 */
export const addLearningSkill = async (uid, rawSkill) => {
  const clean = normalizeSkillName(rawSkill);
  if (!clean) {
    throw new Error('Skill name cannot be empty.');
  }

  const currentProfile = await getUserProfile(uid);
  const currentSkills = currentProfile?.skillsToLearn || [];

  if (hasDuplicateCaseInsensitive(currentSkills, clean)) {
    throw new Error(`"${clean}" is already in your skills to learn.`);
  }

  const userDocRef = doc(db, 'users', uid);
  await updateDoc(userDocRef, {
    skillsToLearn: arrayUnion(clean),
    updatedAt: serverTimestamp(),
  });

  return clean;
};

/**
 * Removes a learning goal from the student's skillsToLearn array
 * 
 * @param {string} uid 
 * @param {string} skillToRemove 
 * @returns {Promise<void>}
 */
export const removeLearningSkill = async (uid, skillToRemove) => {
  const clean = normalizeSkillName(skillToRemove);
  if (!clean || !uid) return;

  const userDocRef = doc(db, 'users', uid);
  await updateDoc(userDocRef, {
    skillsToLearn: arrayRemove(skillToRemove),
    updatedAt: serverTimestamp(),
  });
};

/**
 * Adds an interest to the student's interests array
 * Enforces non-empty string and case-insensitive uniqueness
 * 
 * @param {string} uid 
 * @param {string} rawInterest 
 * @returns {Promise<string>} Clean interest added
 */
export const addInterest = async (uid, rawInterest) => {
  const clean = normalizeSkillName(rawInterest);
  if (!clean) {
    throw new Error('Interest cannot be empty.');
  }

  const currentProfile = await getUserProfile(uid);
  const currentInterests = currentProfile?.interests || [];

  if (hasDuplicateCaseInsensitive(currentInterests, clean)) {
    throw new Error(`"${clean}" is already listed in your interests.`);
  }

  const userDocRef = doc(db, 'users', uid);
  await updateDoc(userDocRef, {
    interests: arrayUnion(clean),
    updatedAt: serverTimestamp(),
  });

  return clean;
};

/**
 * Removes an interest from the student's interests array
 * 
 * @param {string} uid 
 * @param {string} interestToRemove 
 * @returns {Promise<void>}
 */
export const removeInterest = async (uid, interestToRemove) => {
  const clean = normalizeSkillName(interestToRemove);
  if (!clean || !uid) return;

  const userDocRef = doc(db, 'users', uid);
  await updateDoc(userDocRef, {
    interests: arrayRemove(interestToRemove),
    updatedAt: serverTimestamp(),
  });
};

/**
 * Retrieves student profiles from the users collection for the discovery hub
 * Prepares data for Prompt 5 skill matching and filtering
 * Excludes sensitive information
 * 
 * @param {string|null} currentUid - Optional UID to exclude current user from discovery list
 * @returns {Promise<object[]>} List of safe student profile objects
 */
/**
 * Maps a users/{uid} snapshot to the safe public profile shape used across the app.
 */
const mapStudentDoc = (docSnap) => {
  const data = docSnap.data();
  return {
    uid: data.uid || docSnap.id,
    fullName: data.fullName || 'Student',
    email: data.email || '',
    course: data.course || 'BCA (Bachelor of Computer Applications)',
    year: data.year || '3rd Year',
    bio: data.bio || '',
    skillsToTeach: Array.isArray(data.skillsToTeach) ? data.skillsToTeach : [],
    skillsToLearn: Array.isArray(data.skillsToLearn) ? data.skillsToLearn : [],
    interests: Array.isArray(data.interests) ? data.interests : [],
    availability: data.availability || { days: [], preferredTime: '' },
    headline: data.headline || '',
    avatar: data.avatar || '',
    links: data.links || {},
    skillLevels: data.skillLevels || {},
    lastActiveAt: data.lastActiveAt || null,
    createdAt: data.createdAt,
  };
};

/**
 * While the campus community is still small, complement real students with
 * clearly-labelled MCC sample profiles so Discover never looks empty.
 */
const withDemoPadding = (profiles, currentUid) => {
  const peers = profiles.filter((p) => p.uid !== currentUid);
  if (peers.length >= DEMO_PADDING_THRESHOLD) return profiles;
  const sampleProfiles = SAMPLE_STUDENTS
    .filter((s) => s.id !== currentUid && !profiles.some((p) => p.uid === s.id))
    .map(formatSampleStudent);
  return [...profiles, ...sampleProfiles];
};

export const getStudentProfiles = async (currentUid = null) => {
  const profiles = [];

  if (db) {
    try {
      const usersCollection = collection(db, 'users');
      const querySnapshot = await getDocs(usersCollection);

      querySnapshot.forEach((docSnap) => {
        const student = mapStudentDoc(docSnap);
            if (currentUid && (student.uid === currentUid || docSnap.id === currentUid)) return;
        profiles.push(student);
      });
    } catch (error) {
      console.warn('Notice querying Firestore student profiles:', error?.message);
    }
  }

  return withDemoPadding(profiles, currentUid);
};

/**
 * Live campus directory (Sprint 10): every student INCLUDING the current user,
 * so the leaderboard can rank them. Demo padding applies while the campus is small.
 *
 * @returns {() => void} unsubscribe
 */
export const subscribeToStudents = (currentUid, onData, onError) => {
  if (!db) {
    onData(withDemoPadding([], currentUid));
    return () => {};
  }
  // The first snapshot can be the browser's own cache, which may hold only a few
  // people. Let the server confirm it before filling up with samples, but don't
  // wait long: offline, the cache is all there is.
  let wait = null;
  let shown = false;
  const unsubscribe = onSnapshot(
    collection(db, 'users'),
    { includeMetadataChanges: true },
    (snap) => {
      if (shown && !snap.docChanges().length) return;
      clearTimeout(wait);
      const profiles = snap.docs.map(mapStudentDoc);
      const publish = () => {
        shown = true;
        onData(withDemoPadding(profiles, currentUid));
      };
      if (!shown && snap.metadata.fromCache && profiles.length <= DEMO_PADDING_THRESHOLD) wait = setTimeout(publish, 2500);
      else publish();
    },
    (err) => {
      clearTimeout(wait);
      onError?.(err);
      onData(withDemoPadding([], currentUid));
    }
  );
  return () => {
    clearTimeout(wait);
    unsubscribe();
  };
};

/** Sample profiles stop being shown once this many real students have joined. */
export const DEMO_PADDING_THRESHOLD = 6;

/**
 * Live subscription to a single student profile (users/{uid}).
 * @returns {() => void} unsubscribe
 */
export const subscribeToUserProfile = (uid, onData, onError) => {
  if (!db || !uid) return () => {};
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => onData(snap.exists() ? snap.data() : null),
    (err) => onError?.(err)
  );
};

/**
 * Bookmark / un-bookmark a student on the current user's profile.
 */
export const toggleSavedStudent = async (uid, targetUid, shouldSave) => {
  if (!db || !uid || !targetUid) return;
  await updateDoc(doc(db, 'users', uid), {
    savedStudents: shouldSave ? arrayUnion(targetUid) : arrayRemove(targetUid),
    updatedAt: serverTimestamp(),
  });
};

/**
 * Records that the student was active (shown as "Active today" to peers).
 * Throttled by the caller; failures are ignored.
 */
export const touchLastActive = async (uid) => {
  if (!db || !uid) return;
  try {
    await updateDoc(doc(db, 'users', uid), { lastActiveAt: serverTimestamp() });
  } catch (err) {
    // Non-critical (offline, or profile not created yet)
  }
};

/**
 * Re-export matching utilities from matching.js for convenience
 */
export {
  calculateMatchScore,
  extractUniqueTeachingSkills,
  filterAndSortStudents,
} from '../utils/matching.js';

/**
 * Converts Firestore error codes to friendly, student-facing messages
 * 
 * @param {Error|object} error 
 * @returns {string} Friendly error description
 */
export const mapFirestoreError = (error) => {
  if (!error) return 'An error occurred while accessing the database.';

  const code = error.code || '';

  switch (code) {
    case 'permission-denied':
      return 'Permission denied. Make sure you are signed in with a verified college account.';
    case 'not-found':
      return 'The requested record could not be found.';
    case 'already-exists':
      return 'This record already exists in the database.';
    case 'resource-exhausted':
      return 'Database quota exceeded. Please try again shortly.';
    case 'unavailable':
      return 'Database service temporarily unavailable. Please verify your connection.';
    default:
      if (error.message && typeof error.message === 'string') {
        return error.message;
      }
      return 'An error occurred while saving your data. Please try again.';
  }
};

// ===============================================================
// Sprint 6: Skill Swap Requests Functions
// ===============================================================

/**
 * Checks whether an active pending swap request already exists between two students
 * in EITHER direction (userA -> userB OR userB -> userA).
 * 
 * @param {string} userAId - First student UID
 * @param {string} userBId - Second student UID
 * @returns {Promise<boolean>} True if a pending request exists
 */
export const hasPendingSwapRequest = async (userAId, userBId) => {
  if (!db || !userAId || !userBId) return false;

  try {
    const requestsCol = collection(db, 'swapRequests');

    // Direction 1: userA -> userB
    const q1 = query(
      requestsCol,
      where('senderId', '==', userAId),
      where('receiverId', '==', userBId)
    );
    const snap1 = await getDocs(q1);
    const hasPending1 = snap1.docs.some((d) => d.data().status === 'pending');
    if (hasPending1) return true;

    // Direction 2: userB -> userA
    const q2 = query(
      requestsCol,
      where('senderId', '==', userBId),
      where('receiverId', '==', userAId)
    );
    const snap2 = await getDocs(q2);
    const hasPending2 = snap2.docs.some((d) => d.data().status === 'pending');
    return hasPending2;
  } catch (error) {
    console.error('Error checking pending swap requests:', error);
    return false;
  }
};

/**
 * Retrieves the most recent swap request between two students (in either direction).
 * Useful on the student profile page (/student/:uid) to show current relationship state.
 * 
 * @param {string} userAId 
 * @param {string} userBId 
 * @returns {Promise<object|null>} The latest request object, or null if none
 */
export const getLatestSwapRequestBetween = async (userAId, userBId) => {
  if (!db || !userAId || !userBId) return null;

  try {
    const requestsCol = collection(db, 'swapRequests');

    const [snap1, snap2] = await Promise.all([
      getDocs(query(requestsCol, where('senderId', '==', userAId), where('receiverId', '==', userBId))),
      getDocs(query(requestsCol, where('senderId', '==', userBId), where('receiverId', '==', userAId))),
    ]);

    const allRequests = [
      ...snap1.docs.map((d) => ({ id: d.id, ...d.data() })),
      ...snap2.docs.map((d) => ({ id: d.id, ...d.data() })),
    ];

    if (allRequests.length === 0) return null;

    // Sort by createdAt desc
    allRequests.sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
      return timeB - timeA;
    });

    return allRequests[0];
  } catch (error) {
    console.error('Error fetching latest swap request between students:', error);
    return null;
  }
};

/**
 * Creates a new skill swap request document in the swapRequests collection.
 * 
 * @param {object} params
 * @param {string} params.senderId
 * @param {string} params.senderName
 * @param {string} params.receiverId
 * @param {string} params.receiverName
 * @param {string[]} params.senderSkillsToTeach
 * @param {string[]} params.senderSkillsToLearn
 * @param {string[]} params.receiverSkillsToTeach
 * @param {string[]} params.receiverSkillsToLearn
 * @param {string} [params.message]
 * @returns {Promise<object>} Created request object with ID
 */
export const createSwapRequest = async ({
  senderId,
  senderName,
  receiverId,
  receiverName,
  senderSkillsToTeach = [],
  senderSkillsToLearn = [],
  receiverSkillsToTeach = [],
  receiverSkillsToLearn = [],
  message = '',
  offeredSkills = [],
  requestedSkills = [],
  senderCourse = '',
  receiverCourse = '',
}) => {
  if (!db) {
    throw new Error('Database is not initialized. Please check Firebase configuration.');
  }
  if (!senderId) {
    throw new Error('You must be signed in to send a skill swap request.');
  }
  if (!receiverId) {
    throw new Error('Target student recipient is required.');
  }
  if (senderId === receiverId) {
    throw new Error('You cannot send a skill swap request to yourself.');
  }

  // Prevent duplicate pending requests in either direction
  const isPendingAlready = await hasPendingSwapRequest(senderId, receiverId);
  if (isPendingAlready) {
    throw new Error('A pending swap request already exists between you and this student.');
  }

  const payload = {
    senderId,
    senderName: (senderName || 'Student').trim(),
    receiverId,
    receiverName: (receiverName || 'Student').trim(),
    senderSkillsToTeach: Array.isArray(senderSkillsToTeach) ? senderSkillsToTeach : [],
    senderSkillsToLearn: Array.isArray(senderSkillsToLearn) ? senderSkillsToLearn : [],
    receiverSkillsToTeach: Array.isArray(receiverSkillsToTeach) ? receiverSkillsToTeach : [],
    receiverSkillsToLearn: Array.isArray(receiverSkillsToLearn) ? receiverSkillsToLearn : [],
    message: (message || '').trim().slice(0, 1000),
    offeredSkills: (Array.isArray(offeredSkills) ? offeredSkills : []).slice(0, 10),
    requestedSkills: (Array.isArray(requestedSkills) ? requestedSkills : []).slice(0, 10),
    senderCourse: (senderCourse || '').slice(0, 100),
    receiverCourse: (receiverCourse || '').slice(0, 100),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, 'swapRequests'), payload);
    const learn = payload.requestedSkills[0] || payload.receiverSkillsToTeach[0];
    notify({
      recipientId: receiverId,
      actorId: senderId,
      actorName: payload.senderName,
      type: 'swap_request',
      title: `${payload.senderName} wants to swap skills`,
      body: learn ? `They'd like to learn ${learn} from you.` : 'Open the request to review their proposal.',
      link: '/requests',
    });
    return { id: docRef.id, ...payload };
  } catch (error) {
    console.error('Error creating swap request in Firestore:', error);
    throw new Error(mapFirestoreError(error));
  }
};

/**
 * Retrieves all sent swap requests for a student (senderId == userId),
 * sorted by creation date descending.
 * 
 * @param {string} userId - Firebase Auth UID of the student
 * @returns {Promise<object[]>} List of sent requests
 */
export const getSentSwapRequests = async (userId) => {
  if (!db || !userId) return [];

  try {
    const requestsCol = collection(db, 'swapRequests');
    const q = query(requestsCol, where('senderId', '==', userId));
    const snap = await getDocs(q);

    const list = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    // Sort by createdAt desc
    list.sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
      return timeB - timeA;
    });

    return list;
  } catch (error) {
    console.error('Error fetching sent swap requests:', error);
    throw new Error(mapFirestoreError(error));
  }
};

/**
 * Retrieves all received swap requests for a student (receiverId == userId),
 * sorted by creation date descending.
 * 
 * @param {string} userId - Firebase Auth UID of the student
 * @returns {Promise<object[]>} List of received requests
 */
export const getReceivedSwapRequests = async (userId) => {
  if (!db || !userId) return [];

  try {
    const requestsCol = collection(db, 'swapRequests');
    const q = query(requestsCol, where('receiverId', '==', userId));
    const snap = await getDocs(q);

    const list = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    // Sort by createdAt desc
    list.sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
      return timeB - timeA;
    });

    return list;
  } catch (error) {
    console.error('Error fetching received swap requests:', error);
    throw new Error(mapFirestoreError(error));
  }
};

/**
 * Updates a swap request status (pending -> accepted OR pending -> rejected).
 * Enforces receiver ownership and protects against modifying finalized requests.
 * 
 * @param {string} requestId - Request document ID
 * @param {'accepted'|'rejected'} newStatus - New status to set
 * @param {string|null} currentUserId - Current user UID (for receiver verification)
 * @returns {Promise<object>}
 */
export const updateSwapRequestStatus = async (requestId, newStatus, currentUserId = null) => {
  if (!db || !requestId) {
    throw new Error('Invalid request identifier.');
  }
  if (newStatus !== 'accepted' && newStatus !== 'rejected') {
    throw new Error('Status must be either "accepted" or "rejected".');
  }

  try {
    const docRef = doc(db, 'swapRequests', requestId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      throw new Error('Swap request not found.');
    }

    const data = snap.data();

    if (currentUserId && data.receiverId !== currentUserId) {
      throw new Error('Only the recipient of this request can accept or reject it.');
    }

    // Disallow modifying finalized requests
    if (data.status !== 'pending') {
      throw new Error(`This request has already been ${data.status} and cannot be modified.`);
    }

    if (newStatus === 'accepted') {
      // Accept and open the partners' chat thread atomically (Sprint 9).
      const batch = writeBatch(db);
      batch.update(docRef, { status: newStatus, updatedAt: serverTimestamp() });
      batch.set(doc(db, 'conversations', requestId), buildConversationDoc(requestId, data));
      await batch.commit();
    } else {
      await updateDoc(docRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    }

    notify({
      recipientId: data.senderId,
      actorId: data.receiverId,
      actorName: data.receiverName,
      type: newStatus === 'accepted' ? 'swap_accepted' : 'swap_declined',
      title: newStatus === 'accepted'
        ? `${data.receiverName} accepted your swap!`
        : `${data.receiverName} declined your swap request`,
      body: newStatus === 'accepted'
        ? 'Say hello and schedule your first session.'
        : 'You can ask someone else on Discover.',
      link: newStatus === 'accepted' ? `/messages/${requestId}` : '/discover',
    });

    return { id: requestId, ...data, status: newStatus };
  } catch (error) {
    console.error('Error updating swap request status:', error);
    throw new Error(mapFirestoreError(error));
  }
};

// ===============================================================
// Sprint 9: Request lifecycle extensions & live subscriptions
// ===============================================================

/**
 * Initial conversations/{swapRequestId} document for an accepted swap.
 */
export const buildConversationDoc = (requestId, request) => ({
  participants: [request.senderId, request.receiverId],
  participantNames: {
    [request.senderId]: request.senderName || 'Student',
    [request.receiverId]: request.receiverName || 'Student',
  },
  swapRequestId: requestId,
  lastMessage: '',
  lastMessageAt: null,
  lastSenderId: '',
  lastReadAt: {},
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

/**
 * Sender withdraws their own pending request (pending -> cancelled).
 */
export const cancelSwapRequest = async (requestId, currentUserId) => {
  if (!db || !requestId) throw new Error('Invalid request identifier.');

  const docRef = doc(db, 'swapRequests', requestId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) throw new Error('Swap request not found.');

  const data = snap.data();
  if (data.senderId !== currentUserId) {
    throw new Error('Only the student who sent this request can withdraw it.');
  }
  if (data.status !== 'pending') {
    throw new Error(`This request has already been ${data.status} and cannot be withdrawn.`);
  }

  try {
    await updateDoc(docRef, { status: 'cancelled', updatedAt: serverTimestamp() });
    notify({
      recipientId: data.receiverId,
      actorId: data.senderId,
      actorName: data.senderName,
      type: 'swap_cancelled',
      title: `${data.senderName} withdrew their swap request`,
      body: 'The proposal is no longer active.',
      link: '/requests',
    });
    return { id: requestId, ...data, status: 'cancelled' };
  } catch (error) {
    throw new Error(mapFirestoreError(error));
  }
};

const sortByCreatedDesc = (list) =>
  list.sort((a, b) => {
    const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : Date.now());
    const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : Date.now());
    return timeB - timeA;
  });

/**
 * Real-time subscription to every request the student sent or received.
 * Merges both queries and emits a single list sorted newest first.
 *
 * @returns {() => void} unsubscribe
 */
export const subscribeToSwapRequests = (userId, onData, onError) => {
  if (!db || !userId) {
    onData([]);
    return () => {};
  }

  const requestsCol = collection(db, 'swapRequests');
  let sent = [];
  let received = [];
  let sentReady = false;
  let receivedReady = false;
  let sentFromCache = true;
  let receivedFromCache = true;

  const emit = () => {
    if (!sentReady || !receivedReady) return;
    const merged = new Map();
    [...sent, ...received].forEach((r) => merged.set(r.id, r));
    onData(sortByCreatedDesc(Array.from(merged.values())), { fromCache: sentFromCache || receivedFromCache });
  };

  const unsubSent = onSnapshot(
    query(requestsCol, where('senderId', '==', userId)),
    { includeMetadataChanges: true },
    (snap) => {
      sent = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      sentReady = true;
      sentFromCache = snap.metadata.fromCache;
      emit();
    },
    (err) => onError?.(err)
  );

  const unsubReceived = onSnapshot(
    query(requestsCol, where('receiverId', '==', userId)),
    { includeMetadataChanges: true },
    (snap) => {
      received = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      receivedReady = true;
      receivedFromCache = snap.metadata.fromCache;
      emit();
    },
    (err) => onError?.(err)
  );

  return () => {
    unsubSent();
    unsubReceived();
  };
};

// ===============================================================
// ADMINISTRATOR INTERFACE & OVERRIDE OPERATIONS
// ===============================================================

const MOCK_ADMIN_REQUESTS_KEY = 'skillswap_admin_override_requests';

const DEFAULT_DEMO_SWAP_REQUESTS = [
  {
    id: 'req_demo_101',
    senderId: 'stu_ananya_01',
    senderName: 'Ananya Sharma',
    senderCourse: 'BCA (Bachelor of Computer Applications)',
    receiverId: 'stu_pooja_02',
    receiverName: 'Pooja Hegde',
    receiverCourse: 'BA Journalism & Mass Communication',
    senderSkillsToTeach: ['Python Programming', 'React.js'],
    senderSkillsToLearn: ['UI/UX Design', 'Figma Prototyping'],
    receiverSkillsToTeach: ['UI/UX Design', 'Figma Prototyping'],
    receiverSkillsToLearn: ['Python Programming', 'React.js'],
    message: 'Hey Pooja! I can teach you full-stack React and Python for your media portfolio if you can mentor me in Figma and UI design.',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: 'req_demo_102',
    senderId: 'stu_riya_03',
    senderName: 'Riya Sen',
    senderCourse: 'B.Com (Regular / Honors)',
    receiverId: 'stu_tanya_04',
    receiverName: 'Tanya Fernandez',
    receiverCourse: 'BA Psychology & English Literature',
    senderSkillsToTeach: ['Financial Accounting', 'Corporate Taxation'],
    senderSkillsToLearn: ['French Language (A1/A2)', 'Public Speaking'],
    receiverSkillsToTeach: ['French Language (A1/A2)', 'Public Speaking'],
    receiverSkillsToLearn: ['Financial Accounting', 'Excel Modeling'],
    message: 'Hi Tanya! I saw your French teaching profile. Would love to trade corporate accounting assistance for French conversation practice!',
    status: 'accepted',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
  },
  {
    id: 'req_demo_103',
    senderId: 'stu_divya_05',
    senderName: 'Divya Nair',
    senderCourse: 'B.Sc Data Science & AI',
    receiverId: 'stu_sneha_06',
    receiverName: 'Sneha Rao',
    receiverCourse: 'B.Sc Biotechnology & Chemistry',
    senderSkillsToTeach: ['Machine Learning', 'Statistical R'],
    senderSkillsToLearn: ['Scientific Research Writing', 'Biochem'],
    receiverSkillsToTeach: ['Scientific Research Writing'],
    receiverSkillsToLearn: ['Data Science & Machine Learning'],
    message: 'Hi Sneha! We could partner on interdisciplinary bioinformatics. Let me know if you would like to swap!',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
  {
    id: 'req_demo_104',
    senderId: 'stu_meera_07',
    senderName: 'Meera Krishnan',
    senderCourse: 'BBA (Business Administration)',
    receiverId: 'stu_ananya_01',
    receiverName: 'Ananya Sharma',
    receiverCourse: 'BCA (Bachelor of Computer Applications)',
    senderSkillsToTeach: ['Pitch Deck Strategy', 'Marketing Funnels'],
    senderSkillsToLearn: ['Web Development', 'JavaScript'],
    receiverSkillsToTeach: ['Python Programming', 'React.js'],
    receiverSkillsToLearn: ['Business Strategy'],
    message: 'Looking to build an MVP web application for our college entrepreneurship club. Would appreciate peer guidance in JavaScript.',
    status: 'rejected',
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 30).toISOString(),
  }
];

const getStoredAdminRequests = () => {
  try {
    const raw = localStorage.getItem(MOCK_ADMIN_REQUESTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read admin override requests cache:', err);
  }
  return null;
};

const saveStoredAdminRequests = (requests) => {
  try {
    localStorage.setItem(MOCK_ADMIN_REQUESTS_KEY, JSON.stringify(requests));
  } catch (err) {
    console.warn('Could not save admin override requests cache:', err);
  }
};

/**
 * Retrieves ALL swap requests across the entire campus for Administrator review.
 * Merges real Firestore documents with demo requests so the admin always has full visibility.
 * 
 * @returns {Promise<object[]>} List of all requests
 */
export const adminGetAllSwapRequests = async () => {
  let firestoreList = [];

  if (db) {
    try {
      const snap = await getDocs(collection(db, 'swapRequests'));
      firestoreList = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        isFirestore: true,
      }));
    } catch (err) {
      console.warn('Notice: Firestore swapRequests query:', err.message);
    }
  }

  let localRequests = getStoredAdminRequests();
  if (!localRequests) {
    localRequests = DEFAULT_DEMO_SWAP_REQUESTS;
    saveStoredAdminRequests(localRequests);
  }

  const map = new Map();
  localRequests.forEach((req) => map.set(req.id, req));
  firestoreList.forEach((req) => map.set(req.id, req));

  const all = Array.from(map.values());
  all.sort((a, b) => {
    const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
    const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
    return timeB - timeA;
  });

  return all;
};

/**
 * Administrator Override: Force any swap request into accepted, rejected, or pending state.
 * Overrides normal student peer restrictions.
 * 
 * @param {string} requestId 
 * @param {'accepted'|'rejected'|'pending'} newStatus 
 * @returns {Promise<object>} Updated request object
 */
export const adminOverrideSwapRequestStatus = async (requestId, newStatus) => {
  if (!['accepted', 'rejected', 'pending'].includes(newStatus)) {
    throw new Error('Status must be "accepted", "rejected", or "pending".');
  }

  let updatedDoc = null;

  // Try updating Firestore directly if available
  if (db) {
    try {
      const docRef = doc(db, 'swapRequests', requestId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        await updateDoc(docRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
          adminOverridden: true,
          adminOverriddenAt: new Date().toISOString(),
        });
        updatedDoc = { id: requestId, ...snap.data(), status: newStatus, adminOverridden: true };
      }
    } catch (err) {
      console.warn('Firestore admin override direct update:', err.message);
    }
  }

  // Also update local cache so changes are immediately visible
  const localRequests = getStoredAdminRequests() || DEFAULT_DEMO_SWAP_REQUESTS;
  const index = localRequests.findIndex((r) => r.id === requestId);
  if (index !== -1) {
    localRequests[index] = {
      ...localRequests[index],
      status: newStatus,
      updatedAt: new Date().toISOString(),
      adminOverridden: true,
      adminOverriddenAt: new Date().toISOString(),
    };
    saveStoredAdminRequests(localRequests);
    if (!updatedDoc) updatedDoc = localRequests[index];
  } else if (!updatedDoc) {
    const freshOverride = {
      id: requestId,
      status: newStatus,
      updatedAt: new Date().toISOString(),
      adminOverridden: true,
    };
    localRequests.unshift(freshOverride);
    saveStoredAdminRequests(localRequests);
    updatedDoc = freshOverride;
  }

  return updatedDoc;
};

/**
 * Administrator Override: Delete/Purge any swap request
 * 
 * @param {string} requestId 
 * @returns {Promise<boolean>}
 */
export const adminDeleteSwapRequest = async (requestId) => {
  if (db) {
    try {
      const docRef = doc(db, 'swapRequests', requestId);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn('Firestore admin delete:', err.message);
    }
  }

  const localRequests = getStoredAdminRequests() || DEFAULT_DEMO_SWAP_REQUESTS;
  const filtered = localRequests.filter((r) => r.id !== requestId);
  saveStoredAdminRequests(filtered);
  return true;
};

/**
 * Administrator View: Retrieve all students registered in the platform
 * 
 * @returns {Promise<object[]>}
 */
export const adminGetAllStudents = async () => {
  let firestoreStudents = [];

  if (db) {
    try {
      const snap = await getDocs(collection(db, 'users'));
      firestoreStudents = snap.docs.map((d) => ({
        uid: d.id,
        ...d.data(),
        isFirestore: true,
      }));
    } catch (err) {
      console.warn('Notice: Firestore users query:', err.message);
    }
  }

  const map = new Map();
  SAMPLE_STUDENTS.forEach((s) => {
    const formatted = formatSampleStudent(s);
    map.set(formatted.uid, formatted);
  });
  firestoreStudents.forEach((s) => map.set(s.uid, s));

  return Array.from(map.values());
};

/**
 * Administrator Override: Update any student's profile details
 * 
 * @param {string} uid 
 * @param {object} updateData 
 * @returns {Promise<object>}
 */
export const adminUpdateStudentProfile = async (uid, updateData) => {
  if (db) {
    try {
      const docRef = doc(db, 'users', uid);
      await updateDoc(docRef, {
        ...updateData,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Firestore student profile admin update:', err.message);
    }
  }
  return { uid, ...updateData };
};

/**
 * Re-seed demo swap requests for live evaluation/testing
 * 
 * @returns {object[]}
 */
export const adminSeedDemoData = () => {
  saveStoredAdminRequests(DEFAULT_DEMO_SWAP_REQUESTS);
  return DEFAULT_DEMO_SWAP_REQUESTS;
};


