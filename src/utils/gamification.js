/**
 * Skill Swap - Gamification engine (Sprint 10)
 *
 * XP is DERIVED, never stored: it is recomputed from data that students cannot
 * forge on their own (their profile and peer reviews, which security rules only
 * allow after a completed session). That keeps the leaderboard honest without a
 * backend, and means a student's own XP always matches what peers see.
 */

import { calculateProfileCompletion } from './profile.js';

export const LEVELS = [
  { level: 1, name: 'Freshman', min: 0 },
  { level: 2, name: 'Explorer', min: 100 },
  { level: 3, name: 'Contributor', min: 250 },
  { level: 4, name: 'Mentor', min: 500 },
  { level: 5, name: 'Guide', min: 850 },
  { level: 6, name: 'Expert', min: 1300 },
  { level: 7, name: 'Luminary', min: 1900 },
  { level: 8, name: 'Campus Legend', min: 2700 },
];

export const XP_RULES = [
  { id: 'profile', label: 'Profile completion', detail: '1 XP per % complete (max 100)' },
  { id: 'teach', label: 'Skills you teach', detail: '15 XP each (up to 10 skills)' },
  { id: 'learn', label: 'Learning goals', detail: '5 XP each (up to 10 goals)' },
  { id: 'reviewsReceived', label: 'Sessions reviewed by partners', detail: '60 XP each, ±15 XP per star above/below 3★' },
  { id: 'reviewsGiven', label: 'Reviews you write', detail: '25 XP each' },
];

/**
 * @param {object} profile
 * @param {object[]} reviewsReceived reviews where revieweeId == profile.uid
 * @param {object[]} reviewsGiven    reviews where reviewerId == profile.uid
 * @returns {{ total: number, breakdown: { id: string, label: string, xp: number }[] }}
 */
export const computeXp = (profile, reviewsReceived = [], reviewsGiven = []) => {
  const completion = calculateProfileCompletion(profile);
  const teach = Math.min((profile?.skillsToTeach || []).length, 10) * 15;
  const learn = Math.min((profile?.skillsToLearn || []).length, 10) * 5;
  const received = reviewsReceived.reduce((sum, r) => sum + 60 + ((Number(r.rating) || 3) - 3) * 15, 0);
  const given = reviewsGiven.length * 25;

  const breakdown = [
    { id: 'profile', label: 'Profile completion', xp: completion },
    { id: 'teach', label: 'Skills you teach', xp: teach },
    { id: 'learn', label: 'Learning goals', xp: learn },
    { id: 'reviewsReceived', label: 'Peer reviews received', xp: Math.max(0, received) },
    { id: 'reviewsGiven', label: 'Reviews written', xp: given },
  ];
  return { total: breakdown.reduce((s, b) => s + b.xp, 0), breakdown };
};

/**
 * @param {number} xp
 * @returns {{ level: number, name: string, min: number, next: object|null, progress: number, xpIntoLevel: number, xpForNext: number }}
 */
export const getLevelInfo = (xp = 0) => {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.min) current = lvl;
  }
  const next = LEVELS.find((l) => l.level === current.level + 1) || null;
  const xpIntoLevel = xp - current.min;
  const xpForNext = next ? next.min - current.min : 0;
  return {
    ...current,
    next,
    xpIntoLevel,
    xpForNext,
    progress: next ? Math.min(1, xpIntoLevel / xpForNext) : 1,
  };
};

/**
 * Average rating and star distribution per reviewee.
 * @param {object[]} reviews
 * @returns {Map<string, { average: number, count: number, distribution: number[] }>}
 */
export const aggregateRatings = (reviews = []) => {
  const map = new Map();
  reviews.forEach((r) => {
    if (!r?.revieweeId) return;
    const entry = map.get(r.revieweeId) || { sum: 0, count: 0, distribution: [0, 0, 0, 0, 0] };
    const rating = Math.max(1, Math.min(5, Number(r.rating) || 0));
    entry.sum += rating;
    entry.count += 1;
    entry.distribution[rating - 1] += 1;
    map.set(r.revieweeId, entry);
  });
  const result = new Map();
  map.forEach((v, k) => result.set(k, { average: v.count ? v.sum / v.count : 0, count: v.count, distribution: v.distribution }));
  return result;
};

/**
 * Groups reviews by reviewee and reviewer for fast lookups.
 */
export const indexReviews = (reviews = []) => {
  const received = new Map();
  const given = new Map();
  reviews.forEach((r) => {
    if (r.revieweeId) received.set(r.revieweeId, [...(received.get(r.revieweeId) || []), r]);
    if (r.reviewerId) given.set(r.reviewerId, [...(given.get(r.reviewerId) || []), r]);
  });
  return { received, given };
};

/**
 * Leaderboard ranking by XP, then rating, then name.
 * @returns {object[]} students annotated with xp, level, rating, rank
 */
export const rankStudents = (students = [], reviews = []) => {
  const { received, given } = indexReviews(reviews);
  const ratings = aggregateRatings(reviews);
  return students
    .map((s) => {
      const xp = computeXp(s, received.get(s.uid) || [], given.get(s.uid) || []).total;
      return { ...s, xp, levelInfo: getLevelInfo(xp), rating: ratings.get(s.uid) || null, reviewCount: (received.get(s.uid) || []).length };
    })
    .sort((a, b) => b.xp - a.xp || (b.rating?.average || 0) - (a.rating?.average || 0) || (a.fullName || '').localeCompare(b.fullName || ''))
    .map((s, i) => ({ ...s, rank: i + 1 }));
};

/**
 * Achievement catalogue. `scope: 'public'` badges are computed from public data
 * and shown on peers' profiles; `private` ones use your own requests/sessions.
 */
export const ACHIEVEMENTS = [
  { id: 'welcome', name: 'Welcome to Campus', description: 'Create your Skill Swap profile', icon: 'Sparkles', tier: 'bronze', scope: 'public', metric: () => 1, target: 1 },
  { id: 'profile_pro', name: 'Profile Pro', description: 'Reach 100% profile completion', icon: 'BadgeCheck', tier: 'silver', scope: 'public', metric: (c) => c.completion, target: 100 },
  { id: 'polymath', name: 'Polymath', description: 'Offer 5 skills you can teach', icon: 'Layers', tier: 'silver', scope: 'public', metric: (c) => c.teachCount, target: 5 },
  { id: 'curious', name: 'Curious Mind', description: 'Add 5 learning goals', icon: 'Lightbulb', tier: 'bronze', scope: 'public', metric: (c) => c.learnCount, target: 5 },
  { id: 'ice_breaker', name: 'Ice Breaker', description: 'Send your first swap request', icon: 'Send', tier: 'bronze', scope: 'private', metric: (c) => c.requestsSent, target: 1 },
  { id: 'first_handshake', name: 'First Handshake', description: 'Have a swap accepted', icon: 'Handshake', tier: 'bronze', scope: 'private', metric: (c) => c.acceptedSwaps, target: 1 },
  { id: 'connector', name: 'Campus Connector', description: 'Build 5 accepted swap partnerships', icon: 'Network', tier: 'gold', scope: 'private', metric: (c) => c.acceptedSwaps, target: 5 },
  { id: 'conversationalist', name: 'Conversationalist', description: 'Chat with 3 different partners', icon: 'MessagesSquare', tier: 'bronze', scope: 'private', metric: (c) => c.activeChats, target: 3 },
  { id: 'scheduler', name: 'On the Calendar', description: 'Get your first session confirmed', icon: 'CalendarCheck', tier: 'bronze', scope: 'private', metric: (c) => c.sessionsScheduled, target: 1 },
  { id: 'dedicated', name: 'Dedicated Learner', description: 'Complete 5 sessions', icon: 'Flame', tier: 'silver', scope: 'private', metric: (c) => c.sessionsCompleted, target: 5 },
  { id: 'marathoner', name: 'Marathoner', description: 'Complete 15 sessions', icon: 'Trophy', tier: 'gold', scope: 'private', metric: (c) => c.sessionsCompleted, target: 15 },
  { id: 'mentor_debut', name: 'Mentor Debut', description: 'Receive your first peer review', icon: 'GraduationCap', tier: 'bronze', scope: 'public', metric: (c) => c.reviewsReceived, target: 1 },
  { id: 'top_rated', name: 'Top Rated', description: 'Hold a 4.5★+ average across 3+ reviews', icon: 'Star', tier: 'gold', scope: 'public', metric: (c) => (c.ratingAverage >= 4.5 ? c.reviewsReceived : 0), target: 3 },
  { id: 'feedback_hero', name: 'Feedback Hero', description: 'Write 3 reviews for your partners', icon: 'MessageSquareHeart', tier: 'silver', scope: 'public', metric: (c) => c.reviewsGiven, target: 3 },
];

export const TIER_STYLES = {
  bronze: { label: 'Bronze', ring: 'from-amber-700 via-orange-500 to-amber-800', text: 'text-orange-500' },
  silver: { label: 'Silver', ring: 'from-slate-300 via-slate-100 to-slate-400', text: 'text-slate-300' },
  gold: { label: 'Gold', ring: 'from-yellow-300 via-amber-400 to-yellow-600', text: 'text-amber-400' },
};

/**
 * Builds the context object achievement metrics read from.
 */
export const buildAchievementContext = ({
  profile,
  reviewsReceived = [],
  reviewsGiven = [],
  requests = [],
  sessions = [],
  conversations = [],
} = {}) => {
  const uid = profile?.uid;
  const ratingAverage = reviewsReceived.length
    ? reviewsReceived.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviewsReceived.length
    : 0;
  return {
    completion: calculateProfileCompletion(profile),
    teachCount: (profile?.skillsToTeach || []).length,
    learnCount: (profile?.skillsToLearn || []).length,
    requestsSent: requests.filter((r) => r.senderId === uid).length,
    acceptedSwaps: requests.filter((r) => r.status === 'accepted').length,
    activeChats: conversations.filter((c) => c.lastMessage).length,
    sessionsScheduled: sessions.filter((s) => s.status === 'confirmed' || s.status === 'completed').length,
    sessionsCompleted: sessions.filter((s) => s.status === 'completed').length,
    reviewsReceived: reviewsReceived.length,
    reviewsGiven: reviewsGiven.length,
    ratingAverage,
  };
};

/**
 * Evaluates every achievement against a context.
 * @param {object} ctx from buildAchievementContext
 * @param {{ publicOnly?: boolean }} [opts]
 */
export const evaluateAchievements = (ctx, { publicOnly = false } = {}) =>
  ACHIEVEMENTS
    .filter((a) => !publicOnly || a.scope === 'public')
    .map((a) => {
      const value = Math.max(0, Number(a.metric(ctx)) || 0);
      return {
        ...a,
        value: Math.min(value, a.target),
        progress: Math.min(1, value / a.target),
        unlocked: value >= a.target,
      };
    });
