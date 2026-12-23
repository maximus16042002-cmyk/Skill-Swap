/**
 * Skill Swap — business-logic unit tests (Sprints 5–12)
 * Pure functions only, no Firebase needed:  npm test
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateMatchScore,
  computeAffinity,
  getMatchReasons,
  advancedFilterStudents,
  getSharedDays,
} from '../src/utils/matching.js';
import {
  computeXp,
  getLevelInfo,
  aggregateRatings,
  rankStudents,
  evaluateAchievements,
  buildAchievementContext,
  LEVELS,
} from '../src/utils/gamification.js';
import {
  groupSessions,
  hasSessionStarted,
  buildIcs,
  googleCalendarUrl,
  buildMonthGrid,
  defaultProposalTime,
  otherParticipantId,
  whoTeaches,
} from '../src/utils/sessions.js';
import { timeAgo, dateAndTime, formatDuration, getInitials, inSentence, toDate, shortCourse } from '../src/utils/format.js';
import { categorizeSkill, suggestSkills, skillLevelKey, getSkillLevel } from '../src/utils/skillCatalog.js';
import { calculateProfileCompletion, getProfileChecklist, isDemoProfile } from '../src/utils/profile.js';
import { isConversationUnread } from '../src/utils/chat.js';
import { getAvatarPreset, AVATAR_PRESETS } from '../src/utils/avatars.js';

const fullProfile = (overrides = {}) => ({
  uid: 'me',
  fullName: 'Ananya Sharma',
  course: 'BCA (Bachelor of Computer Applications)',
  year: '3rd Year (Sem 5-6)',
  bio: 'I love teaching Python.',
  skillsToTeach: ['Python', 'React.js'],
  skillsToLearn: ['Figma'],
  interests: ['Hackathons'],
  availability: { days: ['Monday', 'Thursday'], preferredTime: '4 PM' },
  ...overrides,
});

const ts = (ms) => ({ toMillis: () => ms, toDate: () => new Date(ms) });

// ---------------------------------------------------------------
describe('matching (Sprint 5 + affinity)', () => {
  const me = fullProfile();
  const pooja = { uid: 'p', fullName: 'Pooja', skillsToTeach: ['Figma'], skillsToLearn: ['python'], availability: { days: ['Thursday'] }, interests: ['hackathons'] };
  const rhea = { uid: 'r', fullName: 'Rhea', skillsToTeach: ['French'], skillsToLearn: ['React.js'], availability: { days: [] } };
  const kavya = { uid: 'k', fullName: 'Kavya', skillsToTeach: ['Guitar'], skillsToLearn: ['Yoga'] };

  test('two-way match scores 100 and is case-insensitive', () => {
    const m = calculateMatchScore(me, pooja);
    assert.equal(m.score, 100);
    assert.equal(m.isTwoWay, true);
    assert.deepEqual(m.matchedTheyTeach, ['Figma']);
    assert.deepEqual(m.matchedICanTeach, ['Python']);
  });

  test('one-way match scores 50, no overlap scores 0', () => {
    assert.equal(calculateMatchScore(me, rhea).score, 50);
    assert.equal(calculateMatchScore(me, kavya).score, 0);
  });

  test('affinity is bounded 0-100 and rewards shared days/interests', () => {
    const withRating = computeAffinity(me, pooja, { average: 5, count: 4 });
    const plain = computeAffinity(me, { ...pooja, availability: { days: [] }, interests: [] });
    assert.ok(withRating <= 100 && withRating > plain);
    assert.equal(computeAffinity(me, kavya), 0);
    assert.deepEqual(getSharedDays(me, pooja), ['Thursday']);
  });

  test('match reasons explain both directions', () => {
    const reasons = getMatchReasons(me, pooja, { average: 4.8, count: 3 });
    assert.ok(reasons.some((r) => r.includes('Figma')));
    assert.ok(reasons.some((r) => r.includes('Python')));
    assert.ok(reasons.some((r) => r.includes('Thursday')));
    assert.ok(reasons.some((r) => r.includes('4.8')));
  });

  test('advanced filters: two-way only, saved only, day and rating sort', () => {
    const students = [pooja, rhea, kavya];
    assert.deepEqual(advancedFilterStudents(students, { currentUserProfile: me, matchType: 'two-way' }).map((s) => s.uid), ['p']);
    assert.deepEqual(advancedFilterStudents(students, { currentUserProfile: me, matchType: 'any-match' }).map((s) => s.uid), ['p', 'r']);
    assert.deepEqual(advancedFilterStudents(students, { currentUserProfile: me, matchType: 'can-teach' }).map((s) => s.uid), ['p']);
    assert.deepEqual(advancedFilterStudents(students, { currentUserProfile: me, wantsSkill: 'react.js' }).map((s) => s.uid), ['r']);
    assert.deepEqual(advancedFilterStudents(students, { currentUserProfile: me, selectedSkill: 'Figma', wantsSkill: 'Python' }).map((s) => s.uid), ['p']);
    assert.deepEqual(advancedFilterStudents(students, { currentUserProfile: me, savedOnly: true, savedIds: ['k'] }).map((s) => s.uid), ['k']);
    assert.deepEqual(advancedFilterStudents(students, { currentUserProfile: me, day: 'Thursday' }).map((s) => s.uid), ['p']);
    const ratings = new Map([['k', { average: 5, count: 2 }], ['r', { average: 3, count: 1 }]]);
    assert.equal(advancedFilterStudents(students, { currentUserProfile: me, sortBy: 'rating', ratings })[0].uid, 'k');
  });

  test('category filter uses the skill catalog', () => {
    const res = advancedFilterStudents([pooja, rhea, kavya], { currentUserProfile: me, category: 'Languages', categorize: categorizeSkill });
    assert.deepEqual(res.map((s) => s.uid), ['r']);
  });
});

// ---------------------------------------------------------------
describe('gamification (Sprint 10)', () => {
  test('XP is derived from profile and verified reviews', () => {
    const xp = computeXp(fullProfile(), [{ rating: 5 }, { rating: 3 }], [{}]);
    // 100 profile + 2*15 teach + 1*5 learn + (90 + 60) received + 25 given
    assert.equal(xp.total, 100 + 30 + 5 + 150 + 25);
    assert.equal(xp.breakdown.find((b) => b.id === 'reviewsReceived').xp, 150);
  });

  test('teaching XP is capped at 10 skills', () => {
    const many = Array.from({ length: 25 }, (_, i) => `Skill ${i}`);
    assert.equal(computeXp(fullProfile({ skillsToTeach: many }), [], []).breakdown.find((b) => b.id === 'teach').xp, 150);
  });

  test('level boundaries and progress', () => {
    assert.equal(getLevelInfo(0).name, 'Freshman');
    assert.equal(getLevelInfo(99).level, 1);
    assert.equal(getLevelInfo(100).name, 'Explorer');
    const mid = getLevelInfo(375);
    assert.equal(mid.name, 'Contributor');
    assert.equal(mid.progress, 0.5);
    const top = getLevelInfo(99999);
    assert.equal(top.level, LEVELS.length);
    assert.equal(top.next, null);
    assert.equal(top.progress, 1);
  });

  test('ratings aggregate averages and distributions', () => {
    const map = aggregateRatings([
      { revieweeId: 'a', rating: 5 },
      { revieweeId: 'a', rating: 4 },
      { revieweeId: 'b', rating: 2 },
    ]);
    assert.equal(map.get('a').average, 4.5);
    assert.deepEqual(map.get('a').distribution, [0, 0, 0, 1, 1]);
    assert.equal(map.get('b').count, 1);
  });

  test('leaderboard ranks by XP then rating', () => {
    const students = [
      fullProfile({ uid: 'low', fullName: 'Low', skillsToTeach: [], skillsToLearn: [], bio: '' }),
      fullProfile({ uid: 'high', fullName: 'High' }),
    ];
    const ranked = rankStudents(students, [{ revieweeId: 'high', reviewerId: 'low', rating: 5 }]);
    assert.deepEqual(ranked.map((s) => s.uid), ['high', 'low']);
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[0].rating.average, 5);
  });

  test('achievements unlock from context and public filter hides private badges', () => {
    const ctx = buildAchievementContext({
      profile: fullProfile({ skillsToTeach: ['a', 'b', 'c', 'd', 'e'] }),
      reviewsReceived: [{ rating: 5 }, { rating: 5 }, { rating: 4 }],
      reviewsGiven: [{}, {}, {}],
      requests: [{ senderId: 'me', status: 'accepted' }],
      sessions: [{ status: 'completed' }],
      conversations: [{ lastMessage: 'hi' }],
    });
    const all = evaluateAchievements(ctx);
    const unlocked = new Set(all.filter((a) => a.unlocked).map((a) => a.id));
    ['welcome', 'profile_pro', 'polymath', 'ice_breaker', 'first_handshake', 'scheduler', 'mentor_debut', 'top_rated', 'feedback_hero'].forEach((id) => assert.ok(unlocked.has(id), id));
    assert.ok(!unlocked.has('connector'));
    const publicOnly = evaluateAchievements(ctx, { publicOnly: true });
    assert.ok(publicOnly.every((a) => a.scope === 'public'));
  });
});

// ---------------------------------------------------------------
describe('sessions (Sprint 9)', () => {
  const now = new Date('2026-10-13T10:00:00Z').getTime();
  const s = (id, status, offsetH, proposedTo = 'me') => ({
    id, status, proposedTo, proposedBy: proposedTo === 'me' ? 'you' : 'me',
    participants: ['me', 'you'], participantNames: { me: 'Me', you: 'Pooja Hegde' },
    skill: 'Figma', durationMinutes: 90, mode: 'in-person', venue: 'Library',
    scheduledAt: ts(now + offsetH * 3600000),
  });

  test('groups sessions into the buckets the page renders', () => {
    const g = groupSessions([
      s('a', 'proposed', 5), s('b', 'proposed', 6, 'you'), s('c', 'confirmed', 24),
      s('d', 'confirmed', -2), s('e', 'completed', -48), s('f', 'cancelled', -2),
      s('g', 'confirmed', -1), s('h', 'proposed', -1), s('i', 'proposed', -3),
    ], 'me', now);
    // Sessions here last 90 minutes: g and h began an hour ago, so they aren't over yet.
    assert.deepEqual(g.onNow.map((x) => x.id), ['g']);
    assert.deepEqual(g.needsResponse.map((x) => x.id), ['h', 'a']);
    assert.deepEqual(g.awaitingPartner.map((x) => x.id), ['b']);
    assert.deepEqual(g.upcoming.map((x) => x.id), ['c']);
    assert.deepEqual(g.toComplete.map((x) => x.id), ['d']);
    assert.deepEqual(g.past.map((x) => x.id), ['f', 'i', 'e']);
  });

  test('a session can be completed only after it starts and requires both students', () => {
    assert.equal(hasSessionStarted(s('x', 'confirmed', 1), now), false);
    assert.equal(hasSessionStarted(s('x', 'confirmed', -1), now), true);

    const iMarked = { ...s('m1', 'confirmed', -1), completedBy: ['me'] };
    const partnerMarked = { ...s('m2', 'confirmed', -1), completedBy: ['you'] };
    const g = groupSessions([iMarked, partnerMarked], 'me', now);
    assert.deepEqual(g.awaitingPartner.map((x) => x.id), ['m1']);
    assert.deepEqual(g.toComplete.map((x) => x.id), ['m2']);
  });

  test('ICS export is RFC 5545 shaped with an alarm', () => {
    const ics = buildIcs(s('abc', 'confirmed', 2), 'me', new Date(now));
    assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
    assert.match(ics, /DTSTART:20261013T120000Z/);
    assert.match(ics, /DTEND:20261013T133000Z/);
    assert.match(ics, /SUMMARY:Skill Swap: Figma with Pooja Hegde/);
    assert.match(ics, /BEGIN:VALARM/);
    assert.ok(ics.endsWith('END:VCALENDAR'));
  });

  test('Google Calendar link carries title and dates', () => {
    const url = new URL(googleCalendarUrl(s('abc', 'confirmed', 2), 'me'));
    assert.equal(url.searchParams.get('action'), 'TEMPLATE');
    assert.equal(url.searchParams.get('dates'), '20261013T120000Z/20261013T133000Z');
    assert.match(url.searchParams.get('text'), /Pooja Hegde/);
  });

  test('month grid is 6 weeks starting on Monday', () => {
    const grid = buildMonthGrid(2026, 9); // October 2026
    assert.equal(grid.length, 42);
    assert.equal(grid[0].getDay(), 1);
    assert.ok(grid.some((d) => d.getMonth() === 9 && d.getDate() === 1));
  });

  test('default proposal time is a future datetime-local value', () => {
    const v = defaultProposalTime(new Date('2026-10-13T10:15:00'));
    assert.equal(v, '2026-10-13T12:00');
    // Late in the evening it suggests the next morning, not midnight.
    assert.equal(defaultProposalTime(new Date('2026-10-13T18:30:00')), '2026-10-14T10:00');
    assert.equal(defaultProposalTime(new Date('2026-10-13T22:30:00')), '2026-10-14T10:00');
    assert.equal(otherParticipantId({ participants: ['me', 'you'] }, 'me'), 'you');

    // Who teaches: the swap request decides, then my own skill lists.
    const me = { uid: 'me', skillsToTeach: ['Python'], skillsToLearn: ['Figma'] };
    const request = { id: 'r1', senderId: 'you', offeredSkills: ['Python'], requestedSkills: ['Figma'] };
    assert.equal(whoTeaches({ skill: 'figma' }, me), 'them');
    assert.equal(whoTeaches({ skill: 'Python' }, me), 'me');
    assert.equal(whoTeaches({ skill: 'Python', swapRequestId: 'r1' }, me, [request]), 'them');
    assert.equal(whoTeaches({ skill: 'Figma', swapRequestId: 'r1' }, me, [request]), 'me');
    assert.equal(whoTeaches({ skill: 'Chess' }, me), null);
  });
});

// ---------------------------------------------------------------
describe('chat, profile, catalog & formatting', () => {
  test('conversation unread detection respects my read receipt', () => {
    const conv = { lastMessage: 'hi', lastSenderId: 'you', lastMessageAt: ts(2000), lastReadAt: { me: ts(1000) } };
    assert.equal(isConversationUnread(conv, 'me'), true);
    assert.equal(isConversationUnread({ ...conv, lastReadAt: { me: ts(3000) } }, 'me'), false);
    assert.equal(isConversationUnread({ ...conv, lastSenderId: 'me' }, 'me'), false);
    assert.equal(isConversationUnread({ ...conv, lastMessage: '' }, 'me'), false);
  });

  test('profile completion matches the Sprint 3 weights', () => {
    assert.equal(calculateProfileCompletion(fullProfile()), 100);
    assert.equal(calculateProfileCompletion(fullProfile({ bio: 'short', skillsToLearn: [] })), 70);
    assert.equal(calculateProfileCompletion(null), 0);
    assert.equal(getProfileChecklist(fullProfile()).every((c) => c.done), true);
    assert.equal(isDemoProfile('mcc-101'), true);
    assert.equal(isDemoProfile('Xy12abc'), false);
  });

  test('skills are categorised and suggestions exclude existing ones', () => {
    assert.equal(categorizeSkill('Python'), 'Programming');
    assert.equal(categorizeSkill('Advanced Figma prototyping'), 'Design');
    assert.equal(categorizeSkill('Underwater basket weaving'), 'Other');
    const s = suggestSkills('py', ['Python']);
    assert.ok(!s.includes('Python'));
    assert.equal(skillLevelKey('React.js'), 'react_js');
    assert.equal(getSkillLevel({ skillLevels: { react_js: 'expert' } }, 'React.js').dots, 4);
  });

  test('formatting helpers', () => {
    const now = Date.now();
    assert.equal(timeAgo(now - 10 * 1000, now), 'just now');
    assert.equal(timeAgo(now - 5 * 60000, now), '5m ago');
    assert.equal(timeAgo(now - 3 * 3600000, now), '3h ago');
    assert.equal(formatDuration(90), '1h 30m');
    assert.equal(formatDuration(45), '45 min');
    assert.equal(getInitials('Ananya Sharma'), 'AS');
    assert.equal(getInitials(''), '');
    assert.equal(inSentence('Tomorrow at 5:00 PM'), 'tomorrow at 5:00 PM');
    assert.equal(inSentence('Thu, Dec 31'), 'Thu, Dec 31');
    assert.doesNotMatch(dateAndTime(new Date()), /today/i);
    assert.equal(toDate({ seconds: 10, nanoseconds: 0 }).getTime(), 10000);
    assert.equal(shortCourse('BCA (Bachelor of Computer Applications)'), 'BCA');
  });

  test('avatar presets are deterministic per user', () => {
    assert.equal(getAvatarPreset('aurora').id, 'aurora');
    assert.equal(getAvatarPreset(undefined, 'uid-1').id, getAvatarPreset(undefined, 'uid-1').id);
    assert.ok(AVATAR_PRESETS.some((p) => p.id === getAvatarPreset('nope', 'x').id));
  });
});
