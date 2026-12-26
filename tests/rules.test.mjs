/**
 * Skill Swap — Firestore Security Rules test suite (Sprints 3–12)
 *
 * Runs against the local Firestore emulator:
 *   npm run test:rules        (starts the emulator, runs this file, stops it)
 * or, with `npm run emulators` already running:
 *   node --test tests/rules.test.mjs
 */

import { test, describe, before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  query,
  where,
  writeBatch,
  serverTimestamp,
  Timestamp,
  arrayUnion,
  setLogLevel,
} from 'firebase/firestore';

const PROJECT_ID = 'demo-skill-swap-rules';
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');

// Most of these tests expect a refusal, and the SDK would print a warning for each.
// An unexpected refusal still fails its test.
setLogLevel('error');

let env;

const ALICE = 'alice';
const BOB = 'bob';
const EVE = 'eve';
const ADMIN = 'admin-uid';

const db = (uid, claims = {}) => {
  if (!uid) return env.unauthenticatedContext().firestore();
  return env.authenticatedContext(uid, {
    email: claims.email !== undefined ? claims.email : `${uid}@mountcarmeluniversity.edu.in`,
    email_verified: claims.email_verified !== undefined ? claims.email_verified : true,
    ...claims,
  }).firestore();
};

const profile = (uid, extra = {}) => ({
  uid,
  fullName: `${uid} Student`,
  email: `${uid}@mountcarmeluniversity.edu.in`,
  course: 'BCA (Bachelor of Computer Applications)',
  year: '3rd Year (Sem 5-6)',
  bio: 'Testing profile',
  interests: [],
  skillsToTeach: ['Python'],
  skillsToLearn: ['Figma'],
  availability: { days: ['Monday'], preferredTime: '4 PM' },
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...extra,
});

const swapRequest = (status = 'pending', extra = {}) => ({
  senderId: ALICE,
  senderName: 'Alice',
  receiverId: BOB,
  receiverName: 'Bob',
  senderSkillsToTeach: ['Python'],
  senderSkillsToLearn: ['Figma'],
  receiverSkillsToTeach: ['Figma'],
  receiverSkillsToLearn: ['Python'],
  message: 'Hi Bob!',
  status,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...extra,
});

const conversation = (swapId = 'swap1') => ({
  participants: [ALICE, BOB],
  participantNames: { [ALICE]: 'Alice', [BOB]: 'Bob' },
  swapRequestId: swapId,
  lastMessage: '',
  lastMessageAt: null,
  lastSenderId: '',
  lastReadAt: {},
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const session = (status = 'proposed', extra = {}) => ({
  swapRequestId: 'swap1',
  participants: [ALICE, BOB],
  participantNames: { [ALICE]: 'Alice', [BOB]: 'Bob' },
  proposedBy: ALICE,
  proposedTo: BOB,
  skill: 'Python',
  scheduledAt: Timestamp.fromDate(new Date(Date.now() + 86400000)),
  durationMinutes: 60,
  mode: 'in-person',
  venue: 'MCC Central Library',
  meetingLink: '',
  notes: '',
  status,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...extra,
});

/** Seeds documents bypassing rules. */
const seed = async (path, data) => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), data);
  });
};

before(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8'), host, port: Number(port) },
  });
});

after(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});

// ---------------------------------------------------------------
describe('users', () => {
  test('unauthenticated visitors cannot read profiles', async () => {
    await seed('users/alice', profile(ALICE));
    await assertFails(getDoc(doc(db(null), 'users/alice')));
  });

  test('students can read peer profiles', async () => {
    await seed('users/alice', profile(ALICE));
    await assertSucceeds(getDoc(doc(db(BOB), 'users/alice')));
  });

  test('a student can create their own profile with optional Sprint 9 fields', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'users/alice'), profile(ALICE, {
      headline: 'Python mentor',
      avatar: 'aurora',
      links: { github: 'https://github.com/alice' },
      skillLevels: { python: 'advanced' },
      savedStudents: [],
    })));
  });

  test('cannot create a profile for someone else', async () => {
    await assertFails(setDoc(doc(db(EVE), 'users/alice'), profile(ALICE)));
  });

  test('rejects unknown fields (schema integrity)', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'users/alice'), profile(ALICE, { role: 'admin' })));
  });

  test('cannot change email on update', async () => {
    await seed('users/alice', profile(ALICE));
    await assertFails(updateDoc(doc(db(ALICE), 'users/alice'), { email: 'hacker@gmail.com' }));
  });

  test('can bookmark a student and record activity', async () => {
    await seed('users/alice', profile(ALICE));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'users/alice'), {
      savedStudents: arrayUnion(BOB),
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }));
  });

  test('cannot edit another student\'s profile', async () => {
    await seed('users/alice', profile(ALICE));
    await assertFails(updateDoc(doc(db(EVE), 'users/alice'), { bio: 'pwned' }));
  });

  test('profiles cannot be deleted', async () => {
    await seed('users/alice', profile(ALICE));
    await assertFails(deleteDoc(doc(db(ALICE), 'users/alice')));
  });

  test('rejects profile creation if email is not verified', async () => {
    const unverifiedUid = 'unverified-student';
    await assertFails(setDoc(
      doc(db(unverifiedUid, { email_verified: false }), `users/${unverifiedUid}`),
      profile(unverifiedUid)
    ));
  });

  test('rejects profile creation for external email domains (@gmail.com)', async () => {
    const extUid = 'external-student';
    await assertFails(setDoc(
      doc(db(extUid, { email: 'student@gmail.com' }), `users/${extUid}`),
      profile(extUid, { email: 'student@gmail.com' })
    ));
  });

  test('allows profile creation for a verified email at another college (.ac.in)', async () => {
    const otherUid = 'other-college-student';
    const email = 'farah.khan@samplecollege.ac.in';
    await assertSucceeds(setDoc(
      doc(db(otherUid, { email }), `users/${otherUid}`),
      profile(otherUid, { email })
    ));
  });

  test('rejects profile creation for a lookalike domain (edu.in.evil.com)', async () => {
    const fakeUid = 'lookalike-student';
    const email = 'student@edu.in.evil.com';
    await assertFails(setDoc(
      doc(db(fakeUid, { email }), `users/${fakeUid}`),
      profile(fakeUid, { email })
    ));
  });

  test('rejects profile creation when document email does not match verified token email', async () => {
    await assertFails(setDoc(
      doc(db(ALICE), 'users/alice'),
      profile(ALICE, { email: 'spoofed@mountcarmeluniversity.edu.in' })
    ));
  });
});

// ---------------------------------------------------------------
describe('swapRequests', () => {
  test('sender can create a pending request with chosen skills', async () => {
    await assertSucceeds(addDoc(collection(db(ALICE), 'swapRequests'), swapRequest('pending', {
      offeredSkills: ['Python'],
      requestedSkills: ['Figma'],
    })));
  });

  test('cannot send a request as someone else', async () => {
    await assertFails(addDoc(collection(db(EVE), 'swapRequests'), swapRequest()));
  });

  test('cannot send a request to yourself', async () => {
    await assertFails(addDoc(collection(db(ALICE), 'swapRequests'), swapRequest('pending', { receiverId: ALICE })));
  });

  test('cannot create a request that is already accepted', async () => {
    await assertFails(addDoc(collection(db(ALICE), 'swapRequests'), swapRequest('accepted')));
  });

  test('third parties cannot read the request', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertFails(getDoc(doc(db(EVE), 'swapRequests/swap1')));
    await assertSucceeds(getDoc(doc(db(BOB), 'swapRequests/swap1')));
  });

  test('participants can list their requests via query', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertSucceeds(getDocs(query(collection(db(BOB), 'swapRequests'), where('receiverId', '==', BOB))));
  });

  test('receiver can accept', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertSucceeds(updateDoc(doc(db(BOB), 'swapRequests/swap1'), { status: 'accepted', updatedAt: serverTimestamp() }));
  });

  test('sender cannot accept their own request', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertFails(updateDoc(doc(db(ALICE), 'swapRequests/swap1'), { status: 'accepted', updatedAt: serverTimestamp() }));
  });

  test('sender can withdraw (cancel) a pending request', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertSucceeds(updateDoc(doc(db(ALICE), 'swapRequests/swap1'), { status: 'cancelled', updatedAt: serverTimestamp() }));
  });

  test('receiver cannot tamper with proposal fields while accepting', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertFails(updateDoc(doc(db(BOB), 'swapRequests/swap1'), { status: 'accepted', message: 'edited', updatedAt: serverTimestamp() }));
  });

  test('finalized requests are immutable', async () => {
    await seed('swapRequests/swap1', swapRequest('rejected'));
    await assertFails(updateDoc(doc(db(BOB), 'swapRequests/swap1'), { status: 'accepted', updatedAt: serverTimestamp() }));
  });

  test('requests cannot be deleted', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertFails(deleteDoc(doc(db(ALICE), 'swapRequests/swap1')));
  });
});

// ---------------------------------------------------------------
describe('conversations & messages', () => {
  test('receiver accepts and opens the chat in one atomic batch', async () => {
    await seed('swapRequests/swap1', swapRequest());
    const bob = db(BOB);
    const batch = writeBatch(bob);
    batch.update(doc(bob, 'swapRequests/swap1'), { status: 'accepted', updatedAt: serverTimestamp() });
    batch.set(doc(bob, 'conversations/swap1'), conversation());
    await assertSucceeds(batch.commit());
  });

  test('cannot open a chat for a pending swap', async () => {
    await seed('swapRequests/swap1', swapRequest());
    await assertFails(setDoc(doc(db(ALICE), 'conversations/swap1'), conversation()));
  });

  test('outsiders cannot open a chat even for an accepted swap', async () => {
    await seed('swapRequests/swap1', swapRequest('accepted'));
    const forged = { ...conversation(), participants: [ALICE, EVE], participantNames: { [ALICE]: 'Alice', [EVE]: 'Eve' } };
    await assertFails(setDoc(doc(db(EVE), 'conversations/swap1'), forged));
  });

  test('participants can check whether a chat exists yet', async () => {
    await assertSucceeds(getDoc(doc(db(ALICE), 'conversations/not-created')));
  });

  test('participants can send messages; outsiders cannot read or write', async () => {
    await seed('swapRequests/swap1', swapRequest('accepted'));
    await seed('conversations/swap1', { ...conversation(), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });

    const alice = db(ALICE);
    const batch = writeBatch(alice);
    batch.set(doc(collection(alice, 'conversations/swap1/messages')), { senderId: ALICE, text: 'Hello Bob', createdAt: serverTimestamp() });
    batch.update(doc(alice, 'conversations/swap1'), {
      lastMessage: 'Hello Bob',
      lastMessageAt: serverTimestamp(),
      lastSenderId: ALICE,
      'lastReadAt.alice': serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await assertSucceeds(batch.commit());

    await assertSucceeds(getDocs(collection(db(BOB), 'conversations/swap1/messages')));
    await assertFails(getDocs(collection(db(EVE), 'conversations/swap1/messages')));
    await assertFails(addDoc(collection(db(EVE), 'conversations/swap1/messages'), { senderId: EVE, text: 'hi', createdAt: serverTimestamp() }));
  });

  test('cannot impersonate the other participant in a message', async () => {
    await seed('conversations/swap1', { ...conversation(), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(addDoc(collection(db(ALICE), 'conversations/swap1/messages'), { senderId: BOB, text: 'fake', createdAt: serverTimestamp() }));
  });

  test('a participant can only update their own read receipt', async () => {
    await seed('conversations/swap1', { ...conversation(), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertSucceeds(updateDoc(doc(db(ALICE), 'conversations/swap1'), { 'lastReadAt.alice': serverTimestamp() }));
    await assertFails(updateDoc(doc(db(ALICE), 'conversations/swap1'), { 'lastReadAt.bob': serverTimestamp() }));
  });

  test('messages are immutable', async () => {
    await seed('conversations/swap1', { ...conversation(), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await seed('conversations/swap1/messages/m1', { senderId: ALICE, text: 'hi', createdAt: Timestamp.now() });
    await assertFails(updateDoc(doc(db(ALICE), 'conversations/swap1/messages/m1'), { text: 'edited' }));
    await assertFails(deleteDoc(doc(db(ALICE), 'conversations/swap1/messages/m1')));
  });
});

// ---------------------------------------------------------------
describe('sessions', () => {
  beforeEach(async () => {
    await seed('swapRequests/swap1', swapRequest('accepted'));
  });

  test('a swap partner can propose a session', async () => {
    await assertSucceeds(addDoc(collection(db(ALICE), 'sessions'), session()));
  });

  test('cannot propose a session for a swap that is not accepted', async () => {
    await seed('swapRequests/swap2', swapRequest('pending'));
    await assertFails(addDoc(collection(db(ALICE), 'sessions'), session('proposed', { swapRequestId: 'swap2' })));
  });

  test('outsiders cannot propose sessions with strangers', async () => {
    await assertFails(addDoc(collection(db(EVE), 'sessions'), session('proposed', {
      proposedBy: EVE, proposedTo: BOB, participants: [EVE, BOB], participantNames: { [EVE]: 'Eve', [BOB]: 'Bob' },
    })));
  });

  test('rejects invalid durations', async () => {
    await assertFails(addDoc(collection(db(ALICE), 'sessions'), session('proposed', { durationMinutes: 5 })));
  });

  test('accepts valid HTTPS and HTTP meeting links', async () => {
    await assertSucceeds(addDoc(collection(db(ALICE), 'sessions'), session('proposed', {
      meetingLink: 'https://meet.jit.si/SkillSwap-MCC-session123',
    })));
    await assertSucceeds(addDoc(collection(db(ALICE), 'sessions'), session('proposed', {
      meetingLink: 'http://meet.example.com/room-456',
    })));
  });

  test('accepts empty or omitted meeting link', async () => {
    const sWithout = session('proposed');
    delete sWithout.meetingLink;
    await assertSucceeds(addDoc(collection(db(ALICE), 'sessions'), sWithout));
    await assertSucceeds(addDoc(collection(db(ALICE), 'sessions'), session('proposed', { meetingLink: '' })));
  });

  test('rejects javascript: URL in meeting link', async () => {
    await assertFails(addDoc(collection(db(ALICE), 'sessions'), session('proposed', {
      meetingLink: 'javascript:alert(1)',
    })));
  });

  test('rejects data: URL in meeting link', async () => {
    await assertFails(addDoc(collection(db(ALICE), 'sessions'), session('proposed', {
      meetingLink: 'data:text/html,<script>alert(1)</script>',
    })));
  });

  test('rejects malformed URLs in meeting link', async () => {
    await assertFails(addDoc(collection(db(ALICE), 'sessions'), session('proposed', {
      meetingLink: 'not-a-valid-url',
    })));
  });

  test('only the invitee can confirm', async () => {
    await seed('sessions/s1', { ...session(), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(updateDoc(doc(db(ALICE), 'sessions/s1'), { status: 'confirmed', updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'sessions/s1'), { status: 'confirmed', updatedAt: serverTimestamp() }));
  });

  test('cancelling records who cancelled', async () => {
    await seed('sessions/s1', { ...session('confirmed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(updateDoc(doc(db(BOB), 'sessions/s1'), { status: 'cancelled', cancelledBy: ALICE, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'sessions/s1'), { status: 'cancelled', cancelledBy: BOB, updatedAt: serverTimestamp() }));
  });

  test('cannot complete a session before it starts', async () => {
    await seed('sessions/s1', { ...session('confirmed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(updateDoc(doc(db(ALICE), 'sessions/s1'), { status: 'completed', completedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });

  test('can complete a confirmed session after it starts once both students confirm', async () => {
    await seed('sessions/s1', {
      ...session('confirmed', { scheduledAt: Timestamp.fromDate(new Date(Date.now() - 3600000)) }),
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    // Single participant cannot unilaterally mark status as completed
    await assertFails(updateDoc(doc(db(ALICE), 'sessions/s1'), { status: 'completed', completedBy: [ALICE], completedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    // Step 1: Alice marks complete (1/2)
    await assertSucceeds(updateDoc(doc(db(ALICE), 'sessions/s1'), { status: 'confirmed', completedBy: [ALICE], updatedAt: serverTimestamp() }));
    // Step 2: Bob marks complete (2/2) -> status becomes completed
    await assertSucceeds(updateDoc(doc(db(BOB), 'sessions/s1'), { status: 'completed', completedBy: [ALICE, BOB], completedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });

  test('a student cannot forge their partner’s completion approval', async () => {
    await seed('sessions/s1', {
      ...session('confirmed', { scheduledAt: Timestamp.fromDate(new Date(Date.now() - 3600000)) }),
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    // Alice tries to record Bob's approval for him (would block completion forever)
    await assertFails(updateDoc(doc(db(ALICE), 'sessions/s1'), { status: 'confirmed', completedBy: [ALICE, BOB], updatedAt: serverTimestamp() }));
    // Alice approves for herself only
    await assertSucceeds(updateDoc(doc(db(ALICE), 'sessions/s1'), { status: 'confirmed', completedBy: [ALICE], updatedAt: serverTimestamp() }));
    // ...and cannot approve twice to complete it alone
    await assertFails(updateDoc(doc(db(ALICE), 'sessions/s1'), { status: 'completed', completedBy: [ALICE, BOB], completedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    // Bob's approval must complete the session, not leave it confirmed
    await assertFails(updateDoc(doc(db(BOB), 'sessions/s1'), { status: 'confirmed', completedBy: [ALICE, BOB], updatedAt: serverTimestamp() }));
  });

  test('cancelling cannot rewrite completion approvals', async () => {
    await seed('sessions/s1', {
      ...session('confirmed', { scheduledAt: Timestamp.fromDate(new Date(Date.now() - 3600000)), completedBy: [ALICE] }),
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    await assertFails(updateDoc(doc(db(BOB), 'sessions/s1'), { status: 'cancelled', cancelledBy: BOB, completedBy: [], updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'sessions/s1'), { status: 'cancelled', cancelledBy: BOB, updatedAt: serverTimestamp() }));
  });

  test('cannot reschedule by editing the time', async () => {
    await seed('sessions/s1', { ...session('confirmed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(updateDoc(doc(db(ALICE), 'sessions/s1'), { scheduledAt: Timestamp.now(), updatedAt: serverTimestamp() }));
  });

  test('outsiders cannot read sessions', async () => {
    await seed('sessions/s1', { ...session(), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(getDoc(doc(db(EVE), 'sessions/s1')));
  });
});

// ---------------------------------------------------------------
describe('reviews', () => {
  const review = (extra = {}) => ({
    sessionId: 's1',
    reviewerId: ALICE,
    reviewerName: 'Alice',
    revieweeId: BOB,
    revieweeName: 'Bob',
    rating: 5,
    comment: 'Great teacher!',
    skill: 'Figma',
    tags: ['Patient teacher'],
    createdAt: serverTimestamp(),
    ...extra,
  });

  test('participant can review a completed session', async () => {
    await seed('sessions/s1', { ...session('completed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertSucceeds(setDoc(doc(db(ALICE), 'reviews/s1_alice'), review()));
  });

  test('cannot review a session that is not completed', async () => {
    await seed('sessions/s1', { ...session('confirmed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(setDoc(doc(db(ALICE), 'reviews/s1_alice'), review()));
  });

  test('review id must be <sessionId>_<reviewerUid> (one review per session)', async () => {
    await seed('sessions/s1', { ...session('completed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(setDoc(doc(db(ALICE), 'reviews/another-id'), review()));
  });

  test('cannot review yourself or inflate ratings', async () => {
    await seed('sessions/s1', { ...session('completed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(setDoc(doc(db(ALICE), 'reviews/s1_alice'), review({ revieweeId: ALICE })));
    await assertFails(setDoc(doc(db(ALICE), 'reviews/s1_alice'), review({ rating: 6 })));
  });

  test('outsiders cannot review sessions they were not in', async () => {
    await seed('sessions/s1', { ...session('completed'), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await assertFails(setDoc(doc(db(EVE), 'reviews/s1_eve'), review({ reviewerId: EVE, reviewerName: 'Eve' })));
  });

  test('reviews are public but immutable; only admins can delete', async () => {
    await seed('reviews/s1_alice', { ...review(), createdAt: Timestamp.now() });
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await assertSucceeds(getDoc(doc(db(EVE), 'reviews/s1_alice')));
    await assertFails(updateDoc(doc(db(ALICE), 'reviews/s1_alice'), { rating: 1 }));
    await assertFails(deleteDoc(doc(db(ALICE), 'reviews/s1_alice')));
    await assertSucceeds(deleteDoc(doc(db(ADMIN), 'reviews/s1_alice')));
  });
});

// ---------------------------------------------------------------
describe('notifications', () => {
  const notification = (extra = {}) => ({
    recipientId: BOB,
    actorId: ALICE,
    actorName: 'Alice',
    type: 'swap_request',
    title: 'Alice wants to swap skills',
    body: 'Open the request',
    link: '/requests',
    read: false,
    createdAt: serverTimestamp(),
    ...extra,
  });

  test('a student can notify another student as themselves', async () => {
    await assertSucceeds(addDoc(collection(db(ALICE), 'notifications'), notification()));
  });

  test('cannot spoof the actor', async () => {
    await assertFails(addDoc(collection(db(EVE), 'notifications'), notification()));
  });

  test('external links are rejected (anti-phishing)', async () => {
    await assertFails(addDoc(collection(db(ALICE), 'notifications'), notification({ link: 'https://evil.example' })));
  });

  test('only the recipient can read, mark read or delete', async () => {
    await seed('notifications/n1', { ...notification(), createdAt: Timestamp.now() });
    await assertFails(getDoc(doc(db(ALICE), 'notifications/n1')));
    await assertSucceeds(getDoc(doc(db(BOB), 'notifications/n1')));
    await assertFails(updateDoc(doc(db(BOB), 'notifications/n1'), { read: true, title: 'changed' }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'notifications/n1'), { read: true }));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'notifications/n1')));
  });
});

// ---------------------------------------------------------------
describe('announcements & admins', () => {
  const announcement = { title: 'Exam week', body: 'Library open late', tone: 'info', authorName: 'Admin', createdAt: serverTimestamp() };

  test('students can read but not write announcements', async () => {
    await seed('announcements/a1', { ...announcement, createdAt: Timestamp.now() });
    await assertSucceeds(getDoc(doc(db(ALICE), 'announcements/a1')));
    await assertFails(addDoc(collection(db(ALICE), 'announcements'), announcement));
  });

  test('allow-listed admins can publish announcements', async () => {
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await assertSucceeds(addDoc(collection(db(ADMIN), 'announcements'), announcement));
  });

  test('nobody can add themselves to the admin allow-list', async () => {
    await assertFails(setDoc(doc(db(EVE), `admins/${EVE}`), { role: 'admin' }));
  });

  test('ordinary users cannot modify or overwrite existing administrator records', async () => {
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await assertFails(updateDoc(doc(db(ALICE), `admins/${ADMIN}`), { role: 'demoted' }));
    await assertFails(setDoc(doc(db(EVE), `admins/${ADMIN}`), { role: 'hacked' }));
  });

  test('ordinary users cannot delete administrator records', async () => {
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await assertFails(deleteDoc(doc(db(EVE), `admins/${ADMIN}`)));
    await assertFails(deleteDoc(doc(db(null), `admins/${ADMIN}`)));
  });

  test('even existing admins cannot create or delete admins through client SDK', async () => {
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await assertFails(setDoc(doc(db(ADMIN), 'admins/new-admin'), { role: 'admin' }));
    await assertFails(deleteDoc(doc(db(ADMIN), `admins/${ADMIN}`)));
  });

  test('ordinary users cannot enumerate or query the admins collection', async () => {
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await assertFails(getDocs(collection(db(ALICE), 'admins')));
    await assertFails(getDocs(collection(db(EVE), 'admins')));
    await assertFails(getDocs(collection(db(null), 'admins')));
  });

  test('ordinary users cannot read another user\'s admin status', async () => {
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await assertFails(getDoc(doc(db(EVE), `admins/${ADMIN}`)));
    await assertFails(getDoc(doc(db(null), `admins/${ADMIN}`)));
    // But the admin themselves can verify their own record
    await assertSucceeds(getDoc(doc(db(ADMIN), `admins/${ADMIN}`)));
  });

  test('self-assigned client custom claims cannot bypass backend rules without console allow-list entry', async () => {
    // Eve simulates forged token with { admin: true } claim
    const forgedEveDb = db(EVE, { admin: true });
    // Attempting to publish an announcement without being in /admins/{uid} must fail
    await assertFails(addDoc(collection(forgedEveDb, 'announcements'), announcement));
    // Attempting to delete a review without being in /admins/{uid} must fail
    await seed('reviews/s1_alice', {
      sessionId: 's1',
      reviewerId: ALICE,
      reviewerName: 'Alice',
      revieweeId: BOB,
      revieweeName: 'Bob',
      rating: 5,
      comment: 'Great',
      skill: 'Python',
      createdAt: Timestamp.now(),
    });
    await assertFails(deleteDoc(doc(forgedEveDb, 'reviews/s1_alice')));
  });

  test('admins can audit requests but not private chats', async () => {
    await seed(`admins/${ADMIN}`, { role: 'admin' });
    await seed('swapRequests/swap1', swapRequest('accepted'));
    await seed('conversations/swap1', { ...conversation(), createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
    await seed('conversations/swap1/messages/m1', { senderId: ALICE, text: 'private', createdAt: Timestamp.now() });
    await assertSucceeds(getDoc(doc(db(ADMIN), 'swapRequests/swap1')));
    await assertFails(getDocs(collection(db(ADMIN), 'conversations/swap1/messages')));
  });

  test('unknown collections are denied by default', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'secrets/x'), { a: 1 }));
  });
});
