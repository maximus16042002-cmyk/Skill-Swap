/**
 * Seeds the LOCAL Firebase Emulator Suite with a realistic Mount Carmel campus:
 * students, swap requests in every state, chats, sessions, reviews,
 * notifications, an announcement and an administrator.
 *
 * Usage (with `npm run emulators` running in another terminal):
 *   npm run seed            # add/refresh demo data
 *   npm run seed -- --reset # wipe the emulator first
 *
 * It refuses to run against anything but localhost emulators.
 */

import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, writeBatch, Timestamp } from 'firebase/firestore';
import { dateAndTime } from '../src/utils/format.js';

const PROJECT_ID = 'demo-skill-swap';
const AUTH_HOST = 'http://127.0.0.1:9099';
const FIRESTORE = { host: '127.0.0.1', port: 8080 };
const PASSWORD = 'skillswap123';
const ADMIN_PASSWORD = 'admin12345';

const now = Date.now();
const HOUR = 3600000;
const DAY = 24 * HOUR;
const at = (offsetMs) => Timestamp.fromDate(new Date(now + offsetMs));
const atDay = (days, hour = 16, minute = 30) => {
  const d = new Date(now + days * DAY);
  d.setHours(hour, minute, 0, 0);
  return Timestamp.fromDate(d);
};

// ---------------------------------------------------------------
// Students
// ---------------------------------------------------------------
const STUDENTS = [
  {
    key: 'ananya', fullName: 'Ananya Sharma', course: 'BCA (Bachelor of Computer Applications)', year: '3rd Year (Sem 5-6)', avatar: 'carmel',
    headline: 'Full-stack dev, React and Python mentor',
    bio: 'Frontend enthusiast who builds React apps for campus clubs. I love teaching Python from zero and want to get better at product design and speaking on stage.',
    skillsToTeach: ['Python', 'React.js', 'Web Development'], skillsToLearn: ['UI/UX Design', 'Figma', 'Public Speaking'],
    interests: ['Hackathons', 'Open Source', 'Coffee'], days: ['Monday', 'Thursday', 'Friday'], time: '4:30 PM – 6:00 PM', venue: 'MCC Central Library',
    levels: { python: 'expert', react_js: 'advanced', web_development: 'advanced' },
    links: { github: 'https://github.com/ananya-dev', linkedin: 'https://linkedin.com/in/ananya-sharma' },
  },
  {
    key: 'pooja', fullName: 'Pooja Hegde', course: 'BA Journalism & Mass Communication', year: '2nd Year (Sem 3-4)', avatar: 'aurora',
    headline: 'Design lead, MCC college magazine',
    bio: 'Freelance UI/UX designer and design lead for the MCC magazine. Want to learn Python so I can analyse readership data myself.',
    skillsToTeach: ['UI/UX Design', 'Figma', 'Adobe Illustrator'], skillsToLearn: ['Python', 'SQL Basics', 'Data Analysis'],
    interests: ['Typography', 'Coffee', 'Zines'], days: ['Tuesday', 'Thursday', 'Friday'], time: '3:30 PM – 5:00 PM', venue: 'Media Studio',
    levels: { ui_ux_design: 'expert', figma: 'expert', adobe_illustrator: 'advanced' },
  },
  {
    key: 'diya', fullName: 'Diya Krishnan', course: 'B.Sc Data Science & AI', year: '3rd Year (Sem 5-6)', avatar: 'lagoon',
    headline: 'ML & statistics nerd',
    bio: 'I love applied statistics and machine learning. Planning to study abroad, so conversational French and public speaking are next on my list.',
    skillsToTeach: ['Statistics', 'Machine Learning', 'R Programming'], skillsToLearn: ['French', 'Public Speaking', 'Python'],
    interests: ['Kaggle', 'Hackathons'], days: ['Wednesday', 'Saturday'], time: 'After 4 PM', venue: 'Computer Science Lab',
    levels: { statistics: 'expert', machine_learning: 'advanced' },
  },
  {
    key: 'rhea', fullName: 'Rhea Fernandes', course: 'BA Psychology & English Literature', year: '2nd Year (Sem 3-4)', avatar: 'rose',
    headline: 'French speaker (DALF B2) and creative writer',
    bio: 'DALF B2 certified French speaker and literature lover. Want to learn digital photography and portrait lighting for my blog.',
    skillsToTeach: ['French', 'Creative Writing', 'Public Speaking'], skillsToLearn: ['Digital Photography', 'Lightroom Editing', 'React.js'],
    interests: ['Poetry', 'Film'], days: ['Monday', 'Tuesday', 'Wednesday'], time: '4:00 PM – 5:30 PM', venue: 'Quadrangle Lawn',
    levels: { french: 'expert', creative_writing: 'advanced' },
  },
  {
    key: 'tanvi', fullName: 'Tanvi Nair', course: 'B.Com (Regular / Honors)', year: '1st Year (Sem 1-2)', avatar: 'gold',
    headline: 'Photography club secretary',
    bio: 'I shoot on a Sony Alpha and run the campus photography club. Looking to learn financial modelling and Excel dashboards.',
    skillsToTeach: ['Digital Photography', 'Lightroom Editing', 'Mobile Photography'], skillsToLearn: ['Financial Modeling', 'Excel Modeling', 'French'],
    interests: ['Street photography', 'Travel'], days: ['Friday', 'Saturday'], time: 'Afternoons', venue: 'Quadrangle Lawn',
    levels: { digital_photography: 'expert' },
  },
  {
    key: 'kavya', fullName: 'Kavya Raman', course: 'B.Sc Biotechnology & Chemistry', year: '2nd Year (Sem 3-4)', avatar: 'orchid',
    headline: 'Guitarist, MCC cultural band',
    bio: 'Acoustic guitar for 6 years and part of the MCC cultural band. Want to pick up yoga and some coding for lab automation.',
    skillsToTeach: ['Acoustic Guitar', 'Music Theory', 'Ukulele Basics'], skillsToLearn: ['Yoga', 'Calisthenics', 'Python'],
    interests: ['Indie music', 'Gardening'], days: ['Tuesday', 'Thursday'], time: '5:00 PM – 6:30 PM', venue: 'Auditorium Foyer',
    levels: { acoustic_guitar: 'expert', music_theory: 'advanced' },
  },
  {
    key: 'sneha', fullName: 'Sneha Joseph', course: 'BBA (Business Administration)', year: '3rd Year (Sem 5-6)', avatar: 'mint',
    headline: 'Certified yoga instructor and track athlete',
    bio: 'Certified yoga instructor and track athlete. I need a tutor for business statistics and want to understand financial accounting properly.',
    skillsToTeach: ['Yoga', 'Calisthenics', 'Nutrition Basics'], skillsToLearn: ['Business Statistics', 'Financial Accounting', 'Acoustic Guitar'],
    interests: ['Running', 'Wellness'], days: ['Monday', 'Wednesday', 'Saturday'], time: '7:00 AM – 8:30 AM', venue: 'Quadrangle Lawn',
    levels: { yoga: 'expert' },
  },
  {
    key: 'meera', fullName: 'Meera Varma', course: 'BA Economics & Political Science', year: '3rd Year (Sem 5-6)', avatar: 'ember',
    headline: 'Debate captain and Model UN delegate',
    bio: 'Debating society captain and MUN delegate. I want to learn video editing for social impact campaigns.',
    skillsToTeach: ['Public Speaking', 'Debate', 'Microeconomics'], skillsToLearn: ['Video Editing', 'Premiere Pro', 'Web Development'],
    interests: ['Policy', 'Podcasts'], days: ['Monday', 'Friday'], time: '4:00 PM – 6:00 PM', venue: 'Seminar Hall 2',
    levels: { public_speaking: 'expert', debate: 'expert' },
  },
  {
    key: 'ishita', fullName: 'Ishita Rao', course: 'BCA (Bachelor of Computer Applications)', year: '2nd Year (Sem 3-4)', avatar: 'ocean',
    headline: 'YouTuber & video editor',
    bio: 'I edit videos for three campus clubs and run a small YouTube channel. Want to learn React so I can build my own portfolio site.',
    skillsToTeach: ['Video Editing', 'Premiere Pro', 'Canva Pro'], skillsToLearn: ['React.js', 'JavaScript'],
    interests: ['Vlogging', 'Anime'], days: ['Thursday', 'Friday'], time: 'After 3 PM', venue: 'Media Studio',
    levels: { video_editing: 'advanced', premiere_pro: 'advanced' },
  },
  {
    key: 'farah', domain: 'samplecollege.ac.in', fullName: 'Farah Khan', course: 'B.Com (Regular / Honors)', year: '3rd Year (Sem 5-6)', avatar: 'forest',
    headline: 'CA aspirant, good with Excel',
    bio: 'CA aspirant who lives in spreadsheets. I can make Excel do anything; I want to design better-looking reports.',
    skillsToTeach: ['Financial Accounting', 'Excel Modeling', 'Financial Modeling'], skillsToLearn: ['UI/UX Design', 'Figma', 'Python'],
    interests: ['Finance', 'Baking'], days: ['Tuesday', 'Thursday'], time: '1:00 PM – 2:00 PM', venue: 'Commerce Block',
    levels: { excel_modeling: 'expert' },
  },
  {
    key: 'nandini', domain: 'samplecollege.ac.in', fullName: 'Nandini Iyer', course: 'M.Sc Data Science', year: 'Postgraduate (PG Sem 1-4)', avatar: 'midnight',
    headline: 'PG researcher, Python and SQL',
    bio: 'Postgraduate data science researcher. Happy to teach Python, SQL and data structures; learning Japanese and keyboard on the side.',
    skillsToTeach: ['Python', 'SQL Basics', 'Data Structures'], skillsToLearn: ['Japanese', 'Keyboard', 'UI/UX Design'],
    interests: ['Research', 'Anime'], days: ['Wednesday', 'Friday'], time: '5:00 PM onwards', venue: 'Computer Science Lab',
    levels: { python: 'expert', sql_basics: 'advanced' },
  },
];

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
const assertLocal = () => {
  if (!AUTH_HOST.includes('127.0.0.1') || FIRESTORE.host !== '127.0.0.1') {
    throw new Error('Refusing to seed: not pointed at local emulators.');
  }
};

const authRequest = async (path, body) => {
  const res = await fetch(`${AUTH_HOST}/identitytoolkit.googleapis.com/v1/${path}?key=demo-api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || `Auth emulator error on ${path}`);
  return json;
};

const ensureAuthUser = async (email, password, displayName) => {
  let idToken;
  let localId;
  try {
    const created = await authRequest('accounts:signUp', { email, password, returnSecureToken: true });
    idToken = created.idToken;
    localId = created.localId;
  } catch (err) {
    if (!String(err.message).includes('EMAIL_EXISTS')) throw err;
    const signedIn = await authRequest('accounts:signInWithPassword', { email, password, returnSecureToken: true });
    idToken = signedIn.idToken;
    localId = signedIn.localId;
  }

  await authRequest('accounts:update', {
    idToken,
    displayName,
    returnSecureToken: false,
  });

  await authRequest('accounts:sendOobCode', {
    requestType: 'VERIFY_EMAIL',
    idToken,
  });
  // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- Local Firebase Auth Emulator requires HTTP on 127.0.0.1:9099
  const oobRes = await fetch(`${AUTH_HOST}/emulator/v1/projects/${PROJECT_ID}/oobCodes`);
  const oobJson = await oobRes.json();
  const oobMatches = (oobJson.oobCodes || []).filter(
    (c) => c.email?.toLowerCase() === email.toLowerCase() && c.requestType === 'VERIFY_EMAIL',
  );
  const oobCode = oobMatches[oobMatches.length - 1]?.oobCode;
  if (!oobCode) {
    throw new Error(`Expected verification oobCode for ${email} in Auth Emulator`);
  }
  await authRequest('accounts:update', { oobCode });

  const lookup = await authRequest('accounts:lookup', { idToken });
  const userRecord = lookup?.users?.[0];
  if (!userRecord?.emailVerified) {
    throw new Error(`Expected seeded emulator account ${email} to have emailVerified=true`);
  }

  return localId;
};

// Most seeded students are at Mount Carmel University; two are at a second
// (made-up) college so the cross-college view has something to show.
const emailFor = (s) => `${s.fullName.toLowerCase().split(' ').join('.')}@${s.domain || 'mountcarmeluniversity.edu.in'}`;

// ---------------------------------------------------------------
// Main
// ---------------------------------------------------------------
const main = async () => {
  assertLocal();
  const reset = process.argv.includes('--reset');

  console.log('🌱 Seeding Skill Swap emulator (project %s)…', PROJECT_ID);
  const env = await initializeTestEnvironment({ projectId: PROJECT_ID, firestore: FIRESTORE });
  if (reset) {
    await env.clearFirestore();
    // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- Local Firebase Auth Emulator requires HTTP on 127.0.0.1:9099
    await fetch(`${AUTH_HOST}/emulator/v1/projects/${PROJECT_ID}/accounts`, { method: 'DELETE' });
    console.log('   cleared existing emulator data');
  }

  // 1. Auth accounts
  const uid = {};
  for (const s of STUDENTS) {
    uid[s.key] = await ensureAuthUser(emailFor(s), PASSWORD, s.fullName);
  }
  const adminUid = await ensureAuthUser('admin@mountcarmeluniversity.edu.in', ADMIN_PASSWORD, 'Administrator');
  console.log('   ✔ %d student accounts + 1 admin', STUDENTS.length);

  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const S = Object.fromEntries(STUDENTS.map((s) => [s.key, s]));

    // 2. Profiles
    let batch = writeBatch(db);
    STUDENTS.forEach((s, i) => {
      batch.set(doc(db, 'users', uid[s.key]), {
        uid: uid[s.key],
        fullName: s.fullName,
        email: emailFor(s),
        course: s.course,
        year: s.year,
        bio: s.bio,
        headline: s.headline,
        avatar: s.avatar,
        interests: s.interests,
        skillsToTeach: s.skillsToTeach,
        skillsToLearn: s.skillsToLearn,
        skillLevels: s.levels || {},
        links: s.links || {},
        savedStudents: s.key === 'ananya' ? [uid.nandini, uid.meera] : [],
        availability: { days: s.days, preferredTime: s.time, venue: s.venue },
        lastActiveAt: at(-(i % 4) * 5 * HOUR),
        createdAt: at(-(40 - i) * DAY),
        updatedAt: at(-i * HOUR),
      });
    });
    batch.set(doc(db, 'admins', adminUid), { role: 'admin', grantedAt: at(0) });
    await batch.commit();
    console.log('   ✔ profiles + admin allow-list');

    // 3. Swap requests
    const swap = (id, from, to, status, { daysAgo = 1, offered, requested, message = '' } = {}) => ({
      id,
      data: {
        senderId: uid[from], senderName: S[from].fullName, senderCourse: S[from].course,
        receiverId: uid[to], receiverName: S[to].fullName, receiverCourse: S[to].course,
        senderSkillsToTeach: S[from].skillsToTeach, senderSkillsToLearn: S[from].skillsToLearn,
        receiverSkillsToTeach: S[to].skillsToTeach, receiverSkillsToLearn: S[to].skillsToLearn,
        offeredSkills: offered || S[from].skillsToTeach.slice(0, 1),
        requestedSkills: requested || S[to].skillsToTeach.slice(0, 1),
        message, status,
        createdAt: at(-daysAgo * DAY),
        updatedAt: at(-daysAgo * DAY + (status === 'pending' ? 0 : 3 * HOUR)),
      },
    });

    const swaps = [
      swap('swap-ananya-pooja', 'ananya', 'pooja', 'accepted', { daysAgo: 16, offered: ['Python'], requested: ['Figma', 'UI/UX Design'], message: 'Hi Pooja! I can take you from zero to pandas if you can teach me Figma properly 🙏' }),
      swap('swap-rhea-ananya', 'rhea', 'ananya', 'accepted', { daysAgo: 8, offered: ['Public Speaking'], requested: ['React.js'], message: 'Bonjour! I want to build a site for my poetry blog. I can coach you for your seminar presentation in return.' }),
      swap('swap-ishita-ananya', 'ishita', 'ananya', 'accepted', { daysAgo: 5, offered: ['Video Editing'], requested: ['React.js'], message: 'Your React projects are so clean! Video editing for React lessons?' }),
      swap('swap-diya-ananya', 'diya', 'ananya', 'pending', { daysAgo: 0.12, offered: ['Statistics'], requested: ['Python'], message: 'Hi Ananya! I teach stats and ML and would love to level up my Python for my final-year project.' }),
      swap('swap-meera-ananya', 'meera', 'ananya', 'pending', { daysAgo: 1, offered: ['Public Speaking'], requested: ['Web Development'], message: 'Debate captain here 🎤 Happy to coach you on public speaking if you help me build a campaign website.' }),
      swap('swap-ananya-farah', 'ananya', 'farah', 'pending', { daysAgo: 2, offered: ['Python'], requested: ['Excel Modeling'], message: 'Hey Farah, Python for Excel automation?' }),
      swap('swap-ananya-kavya', 'ananya', 'kavya', 'rejected', { daysAgo: 6, offered: ['Python'], requested: ['Acoustic Guitar'] }),
      swap('swap-pooja-nandini', 'pooja', 'nandini', 'accepted', { daysAgo: 20, offered: ['UI/UX Design'], requested: ['Python', 'SQL Basics'] }),
      swap('swap-tanvi-rhea', 'tanvi', 'rhea', 'accepted', { daysAgo: 18, offered: ['Digital Photography'], requested: ['French'] }),
      swap('swap-sneha-kavya', 'sneha', 'kavya', 'accepted', { daysAgo: 15, offered: ['Yoga'], requested: ['Acoustic Guitar'] }),
      swap('swap-meera-ishita', 'meera', 'ishita', 'accepted', { daysAgo: 14, offered: ['Public Speaking'], requested: ['Video Editing'] }),
      swap('swap-diya-nandini', 'diya', 'nandini', 'accepted', { daysAgo: 12, offered: ['Machine Learning'], requested: ['Python'] }),
      swap('swap-farah-sneha', 'farah', 'sneha', 'pending', { daysAgo: 3, offered: ['Financial Accounting'], requested: ['Yoga'] }),
    ];
    batch = writeBatch(db);
    swaps.forEach((s) => batch.set(doc(db, 'swapRequests', s.id), s.data));
    await batch.commit();
    console.log('   ✔ %d swap requests', swaps.length);

    // 4. Conversations + messages
    const chat = async (swapId, a, b, lines, { readByA = true, readByB = true } = {}) => {
      const msgs = lines.map(([who, text, offsetMs]) => ({ who, text, at: at(offsetMs) }));
      const last = msgs[msgs.length - 1];
      const convRef = doc(db, 'conversations', swapId);
      await setDoc(convRef, {
        participants: [uid[a], uid[b]],
        participantNames: { [uid[a]]: S[a].fullName, [uid[b]]: S[b].fullName },
        swapRequestId: swapId,
        lastMessage: last.text.slice(0, 500),
        lastMessageAt: last.at,
        lastSenderId: uid[last.who],
        lastReadAt: {
          [uid[a]]: readByA ? at(0) : at(-3 * DAY),
          [uid[b]]: readByB ? at(0) : at(-3 * DAY),
        },
        createdAt: msgs[0].at,
        updatedAt: last.at,
      });
      const mb = writeBatch(db);
      msgs.forEach((m, i) => mb.set(doc(db, 'conversations', swapId, 'messages', `m${String(i).padStart(3, '0')}`), {
        senderId: uid[m.who], text: m.text, createdAt: m.at,
      }));
      await mb.commit();
    };

    await chat('swap-ananya-pooja', 'ananya', 'pooja', [
      ['pooja', 'Yay, accepted! When do you want to start? 😄', -15.9 * DAY],
      ['ananya', 'Library reading hall, Thursday 4:30? We can do Python basics first.', -15.8 * DAY],
      ['pooja', 'Perfect. I\'ll bring my laptop. Should I install anything?', -15.7 * DAY],
      ['ananya', 'Just install Python 3 and VS Code. I\'ll share a starter notebook.', -15.6 * DAY],
      ['pooja', 'That session was SO good. Pandas finally makes sense 🙌', -9.8 * DAY],
      ['ananya', 'You picked it up fast! Figma next time? I\'m stuck on auto-layout.', -9.7 * DAY],
      ['pooja', 'Haha everyone is. I\'ll make you a little practice file.', -9.6 * DAY],
      ['pooja', 'Booked our next Figma session for Wednesday, see you at the library!', -1 * DAY],
      ['ananya', 'Confirmed ✅ bringing snacks this time.', -0.9 * DAY],
    ]);
    await chat('swap-rhea-ananya', 'rhea', 'ananya', [
      ['ananya', 'Hi Rhea! Excited to help with the blog. Do you have a design in mind?', -7.5 * DAY],
      ['rhea', 'Something minimal, like a literary magazine. I\'ll send references!', -7.4 * DAY],
      ['rhea', 'Also my seminar is next week, can we do a speaking practice run first?', -2 * DAY],
      ['rhea', 'I proposed a session for tomorrow evening, let me know if that works 🙂', -0.2 * DAY],
    ], { readByB: false });
    await chat('swap-ishita-ananya', 'ishita', 'ananya', [
      ['ishita', 'Thanks for accepting! Can we start with React components?', -4.5 * DAY],
      ['ananya', 'Yes! Let\'s build your portfolio hero section together.', -4.4 * DAY],
      ['ishita', 'See you in the CS lab today!', -0.1 * DAY],
    ]);
    await chat('swap-pooja-nandini', 'pooja', 'nandini', [
      ['nandini', 'SQL joins today?', -12 * DAY],
      ['pooja', 'Yes please! And I\'ll review your dashboard mockups.', -11.9 * DAY],
    ]);
    console.log('   ✔ conversations with message history');

    // 5. Sessions
    const session = (id, swapId, a, b, proposer, skill, scheduledAt, status, extra = {}) => ({
      id,
      data: {
        swapRequestId: swapId,
        participants: [uid[a], uid[b]],
        participantNames: { [uid[a]]: S[a].fullName, [uid[b]]: S[b].fullName },
        proposedBy: uid[proposer],
        proposedTo: proposer === a ? uid[b] : uid[a],
        skill,
        scheduledAt,
        durationMinutes: extra.duration || 60,
        mode: extra.mode || 'in-person',
        venue: extra.venue || 'MCC Central Library — Reading Hall',
        meetingLink: extra.meetingLink || '',
        notes: extra.notes || '',
        status,
        ...(status === 'completed' ? { completedBy: [uid[a], uid[b]], completedAt: Timestamp.fromMillis(scheduledAt.toMillis() + 2 * HOUR) } : {}),
        createdAt: Timestamp.fromMillis(scheduledAt.toMillis() - 2 * DAY),
        updatedAt: Timestamp.fromMillis(scheduledAt.toMillis() - DAY),
      },
    });

    const sessions = [
      session('sess-ap-1', 'swap-ananya-pooja', 'ananya', 'pooja', 'ananya', 'Python', atDay(-10, 16, 30), 'completed', { notes: 'Python basics + pandas intro' }),
      session('sess-ap-2', 'swap-ananya-pooja', 'ananya', 'pooja', 'pooja', 'Figma', atDay(-3, 16, 30), 'completed', { notes: 'Auto-layout deep dive' }),
      session('sess-ap-3', 'swap-ananya-pooja', 'ananya', 'pooja', 'pooja', 'UI/UX Design', atDay(2, 16, 30), 'confirmed', { duration: 90, notes: 'Wireframing the blog homepage' }),
      session('sess-ra-1', 'swap-rhea-ananya', 'rhea', 'ananya', 'rhea', 'Public Speaking', atDay(1, 17, 0), 'proposed', { venue: 'Seminar Hall 2', notes: 'Seminar dry-run with feedback' }),
      session('sess-ia-1', 'swap-ishita-ananya', 'ishita', 'ananya', 'ishita', 'React.js', at(-30 * 60000), 'confirmed', { venue: 'Computer Science Lab (Block C)', notes: 'Portfolio hero section', duration: 120 }),
      session('sess-ia-2', 'swap-ishita-ananya', 'ishita', 'ananya', 'ananya', 'Video Editing', atDay(5, 15, 0), 'confirmed', { mode: 'online', venue: 'Online', duration: 45 }),
      session('sess-pn-1', 'swap-pooja-nandini', 'pooja', 'nandini', 'nandini', 'SQL Basics', atDay(-12, 17, 0), 'completed'),
      session('sess-pn-2', 'swap-pooja-nandini', 'pooja', 'nandini', 'pooja', 'UI/UX Design', atDay(-6, 17, 0), 'completed'),
      session('sess-tr-1', 'swap-tanvi-rhea', 'tanvi', 'rhea', 'tanvi', 'Digital Photography', atDay(-14, 11, 0), 'completed', { venue: 'Quadrangle Lawn' }),
      session('sess-tr-2', 'swap-tanvi-rhea', 'tanvi', 'rhea', 'rhea', 'French', atDay(-7, 11, 0), 'completed'),
      session('sess-sk-1', 'swap-sneha-kavya', 'sneha', 'kavya', 'sneha', 'Yoga', atDay(-9, 7, 0), 'completed', { venue: 'Quadrangle Lawn' }),
      session('sess-sk-2', 'swap-sneha-kavya', 'sneha', 'kavya', 'kavya', 'Acoustic Guitar', atDay(-4, 17, 0), 'completed', { venue: 'Auditorium Foyer' }),
      session('sess-mi-1', 'swap-meera-ishita', 'meera', 'ishita', 'meera', 'Video Editing', atDay(-8, 16, 0), 'completed', { venue: 'Media Studio (Journalism Block)' }),
      session('sess-dn-1', 'swap-diya-nandini', 'diya', 'nandini', 'diya', 'Python', atDay(-5, 17, 0), 'completed', { venue: 'Computer Science Lab (Block C)' }),
      session('sess-dn-2', 'swap-diya-nandini', 'diya', 'nandini', 'nandini', 'Machine Learning', atDay(-2, 17, 0), 'cancelled', { venue: 'Computer Science Lab (Block C)' }),
    ];
    batch = writeBatch(db);
    sessions.forEach((s) => batch.set(doc(db, 'sessions', s.id), s.data));
    await batch.commit();
    console.log('   ✔ %d sessions', sessions.length);

    // 6. Reviews (id = sessionId_reviewerUid)
    const review = (sessionId, from, to, rating, comment, skill, tags, daysAgo) => ({
      id: `${sessionId}_${uid[from]}`,
      data: {
        sessionId, reviewerId: uid[from], reviewerName: S[from].fullName,
        revieweeId: uid[to], revieweeName: S[to].fullName,
        rating, comment, skill, tags, createdAt: at(-daysAgo * DAY),
      },
    });
    const reviews = [
      review('sess-ap-1', 'pooja', 'ananya', 5, 'Ananya explains Python like a story. Pandas finally clicked for me!', 'Python', ['Explains clearly', 'Patient teacher'], 9.5),
      review('sess-ap-1', 'ananya', 'pooja', 5, 'Brilliant learner and so much fun to work with.', 'Python', ['Fun to learn with'], 9.4),
      review('sess-ap-2', 'ananya', 'pooja', 5, 'Pooja\'s Figma practice file is gold. Auto-layout makes sense now.', 'Figma', ['Great resources', 'Well prepared'], 2.5),
      review('sess-pn-1', 'pooja', 'nandini', 5, 'Nandini makes SQL joins feel easy.', 'SQL Basics', ['Explains clearly'], 11),
      review('sess-pn-1', 'nandini', 'pooja', 4, 'Great energy, came prepared with questions.', 'SQL Basics', ['Well prepared'], 11),
      review('sess-pn-2', 'nandini', 'pooja', 5, 'Her design feedback transformed my dashboard.', 'UI/UX Design', ['Gave useful feedback'], 5.5),
      review('sess-tr-1', 'rhea', 'tanvi', 5, 'Learned manual mode in one afternoon!', 'Digital Photography', ['Patient teacher', 'Fun to learn with'], 13),
      review('sess-tr-2', 'tanvi', 'rhea', 5, 'Très bien! Rhea is a wonderful French tutor.', 'French', ['Explains clearly'], 6.5),
      review('sess-sk-1', 'kavya', 'sneha', 5, 'My back pain is gone. Sneha is amazing.', 'Yoga', ['Punctual', 'Patient teacher'], 8.5),
      review('sess-sk-2', 'sneha', 'kavya', 4, 'Learned three chords and a strumming pattern!', 'Acoustic Guitar', ['Fun to learn with'], 3.5),
      review('sess-mi-1', 'meera', 'ishita', 5, 'Ishita\'s Premiere Pro shortcuts saved me hours.', 'Video Editing', ['Great resources'], 7.5),
      review('sess-mi-1', 'ishita', 'meera', 4, 'Super confident speaker, great tips.', 'Video Editing', ['Gave useful feedback'], 7.4),
      review('sess-dn-1', 'diya', 'nandini', 5, 'Clear, structured and patient.', 'Python', ['Explains clearly', 'Well prepared'], 4.5),
    ];
    batch = writeBatch(db);
    reviews.forEach((r) => batch.set(doc(db, 'reviews', r.id), r.data));
    await batch.commit();
    console.log('   ✔ %d reviews', reviews.length);

    // 7. Notifications for the demo account (Ananya)
    const notification = (id, actor, type, title, body, link, hoursAgo, read) => ({
      id,
      data: {
        recipientId: uid.ananya, actorId: uid[actor], actorName: S[actor].fullName,
        type, title, body, link, read, createdAt: at(-hoursAgo * HOUR),
      },
    });
    const notifications = [
      notification('n-diya-req', 'diya', 'swap_request', 'Diya Krishnan wants to swap skills', 'They\'d like to learn Python from you.', '/requests', 3, false),
      notification('n-rhea-sess', 'rhea', 'session_proposed', 'Rhea Fernandes proposed a Public Speaking session', `${dateAndTime(atDay(1, 17, 0))}, Seminar Hall 2`, '/sessions', 5, false),
      notification('n-meera-req', 'meera', 'swap_request', 'Meera Varma wants to swap skills', 'They\'d like to learn Web Development from you.', '/requests', 24, false),
      notification('n-pooja-conf', 'pooja', 'session_confirmed', 'Pooja Hegde confirmed your UI/UX Design session', 'See you there!', '/sessions', 22, true),
      notification('n-pooja-rev', 'pooja', 'review_received', 'Pooja Hegde rated your session ★★★★★', '“Ananya explains Python like a story.”', `/student/${uid.ananya}`, 228, true),
      notification('n-ishita-acc', 'ishita', 'swap_accepted', 'Ishita Rao accepted your swap!', 'Say hello and schedule your first session.', '/messages/swap-ishita-ananya', 120, true),
    ];
    batch = writeBatch(db);
    notifications.forEach((n) => batch.set(doc(db, 'notifications', n.id), n.data));
    await batch.commit();

    // 8. Announcement
    await setDoc(doc(db, 'announcements', 'skill-swap-week'), {
      title: 'Skill Swap Week starts Monday',
      body: 'Complete a session during Skill Swap Week and get featured on the campus leaderboard. Library reading hall rooms are reserved 4–6 PM daily.',
      tone: 'info',
      authorName: 'MCC Academic Affairs',
      createdAt: at(-2 * HOUR),
    });
    console.log('   ✔ notifications + announcement');
  });

  await env.cleanup();

  console.log('\n✅ Done! Sign in at http://localhost:5173 (npm run dev:emu)');
  console.log('   Student : ananya.sharma@mountcarmeluniversity.edu.in / %s', PASSWORD);
  console.log('   Others  : <first>.<last>@mountcarmeluniversity.edu.in / %s  (e.g. pooja.hegde@…)', PASSWORD);
  console.log('   Second college: farah.khan@ and nandini.iyer@samplecollege.ac.in');
  console.log('   Admin   : admin@mountcarmeluniversity.edu.in / %s', ADMIN_PASSWORD);
};

main().catch((err) => {
  console.error('❌ Seeding failed:', err.message);
  process.exit(1);
});
