/**
 * Skill Swap - Student Discovery & Skill Matching Utilities
 * Sprint 5: Student Discovery + Skill Matching
 * 
 * Implements deterministic client-side reciprocal matching:
 * - +50% if peer's teaching skill matches my learning skill (they can teach me)
 * - +50% if my teaching skill matches peer's learning skill (I can teach them)
 * - Max = 100%, No overlap = 0%
 * - Case-insensitive and trimmed whitespace comparison
 */

import { joinWords, pluralize } from './format.js';

/**
 * Normalizes a skill string for comparison (trimmed, lowercased)
 * @param {string} skill 
 * @returns {string}
 */
export const normalizeSkill = (skill) => {
  if (!skill || typeof skill !== 'string') return '';
  return skill.trim().toLowerCase();
};

/**
 * Calculates the reciprocal compatibility score between current student and another student.
 * 
 * @param {object} myProfile - The logged-in student's profile
 * @param {object} otherStudent - Another student's profile
 * @returns {{ score: number, matchedTheyTeach: string[], matchedICanTeach: string[], isTwoWay: boolean }}
 */
export const calculateMatchScore = (myProfile, otherStudent) => {
  if (!myProfile || !otherStudent) {
    return { score: 0, matchedTheyTeach: [], matchedICanTeach: [], isTwoWay: false };
  }

  const myTeaches = Array.isArray(myProfile.skillsToTeach) ? myProfile.skillsToTeach : [];
  const myLearns = Array.isArray(myProfile.skillsToLearn) ? myProfile.skillsToLearn : [];

  const theirTeaches = Array.isArray(otherStudent.skillsToTeach) ? otherStudent.skillsToTeach : [];
  const theirLearns = Array.isArray(otherStudent.skillsToLearn) ? otherStudent.skillsToLearn : [];

  // 1. Check if they can teach something I want to learn (+50%)
  const matchedTheyTeach = theirTeaches.filter((theirSkill) => {
    const cleanTheir = normalizeSkill(theirSkill);
    if (!cleanTheir) return false;
    return myLearns.some((myGoal) => normalizeSkill(myGoal) === cleanTheir);
  });

  // 2. Check if I can teach something they want to learn (+50%)
  const matchedICanTeach = myTeaches.filter((mySkill) => {
    const cleanMy = normalizeSkill(mySkill);
    if (!cleanMy) return false;
    return theirLearns.some((theirGoal) => normalizeSkill(theirGoal) === cleanMy);
  });

  let score = 0;
  if (matchedTheyTeach.length > 0) score += 50;
  if (matchedICanTeach.length > 0) score += 50;

  return {
    score: Math.min(100, score),
    matchedTheyTeach,
    matchedICanTeach,
    isTwoWay: score === 100,
  };
};

/**
 * Extracts all unique teaching skills available across a list of student profiles.
 * Dynamically populates the "All Skills" filter dropdown without hardcoding.
 * 
 * @param {object[]} students 
 * @returns {string[]} Sorted array of unique teaching skill names
 */
export const extractUniqueTeachingSkills = (students = []) => {
  if (!Array.isArray(students)) return [];

  const skillMap = new Map();

  students.forEach((student) => {
    const skills = Array.isArray(student.skillsToTeach) ? student.skillsToTeach : [];
    skills.forEach((skill) => {
      const clean = normalizeSkill(skill);
      if (clean && !skillMap.has(clean)) {
            skillMap.set(clean, skill.trim());
      }
    });
  });

  return Array.from(skillMap.values()).sort((a, b) => a.localeCompare(b));
};

/**
 * Filters and sorts students based on search query, teaching skill filter, and match score.
 * 
 * Sorting order:
 * 1. Highest match percentage first
 * 2. Then alphabetically by student full name
 * 
 * @param {object[]} students - Raw list of peer students (excluding current user)
 * @param {object} params
 * @param {string} params.searchQuery - Name or skill search
 * @param {string} params.selectedSkill - Filter by teaching skill ('All' or specific skill)
 * @param {object} params.currentUserProfile - Profile of logged-in student for match score
 * @returns {object[]} Filtered and sorted students with match details attached
 */
export const filterAndSortStudents = (students = [], { searchQuery = '', selectedSkill = 'All', currentUserProfile = null } = {}) => {
  if (!Array.isArray(students)) return [];

  const q = (searchQuery || '').trim().toLowerCase();
  const targetSkill = (selectedSkill || 'All').trim().toLowerCase();

  return students
    .map((student) => {
      const matchDetails = calculateMatchScore(currentUserProfile, student);
      return {
        ...student,
        matchScore: matchDetails.score,
        matchedTheyTeach: matchDetails.matchedTheyTeach,
        matchedICanTeach: matchDetails.matchedICanTeach,
        isTwoWay: matchDetails.isTwoWay,
      };
    })
    .filter((student) => {
      // 1. Skill Filter: must teach the selected skill
      if (targetSkill !== 'all') {
        const teachesSelected = (student.skillsToTeach || []).some(
          (s) => normalizeSkill(s) === targetSkill
        );
        if (!teachesSelected) return false;
      }

      // 2. Search Query: across Name, Course, skillsToTeach, skillsToLearn
      if (q) {
        const nameMatch = (student.fullName || '').toLowerCase().includes(q);
        const courseMatch = (student.course || '').toLowerCase().includes(q);
        const teachMatch = (student.skillsToTeach || []).some((s) =>
          normalizeSkill(s).includes(q)
        );
        const learnMatch = (student.skillsToLearn || []).some((s) =>
          normalizeSkill(s).includes(q)
        );

        if (!nameMatch && !courseMatch && !teachMatch && !learnMatch) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      // Primary: Highest match score first
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      // Secondary: Alphabetical by student name
      const nameA = a.fullName || '';
      const nameB = b.fullName || '';
      return nameA.localeCompare(nameB);
    });
};

// ===============================================================
// Sprint 9+: Affinity ranking, match reasons and advanced filtering
// The Sprint 5 reciprocal score above stays the headline "Match %".
// Affinity layers secondary signals on top to break ties and power
// "Smart picks": shared availability, shared interests, reputation.
// ===============================================================

const lowerSet = (list = []) => new Set((Array.isArray(list) ? list : []).map(normalizeSkill).filter(Boolean));

/** Days both students listed as available. */
export const getSharedDays = (a, b) => {
  const bDays = lowerSet(b?.availability?.days);
  return (a?.availability?.days || []).filter((d) => bDays.has(normalizeSkill(d)));
};

/** Interests both students share. */
export const getSharedInterests = (a, b) => {
  const bInterests = lowerSet(b?.interests);
  return (a?.interests || []).filter((i) => bInterests.has(normalizeSkill(i)));
};

/**
 * Affinity score (0-100) used to rank recommendations.
 * 70% reciprocal match, then overlap depth, shared days, shared interests,
 * same course and reputation.
 *
 * @param {object} me
 * @param {object} other
 * @param {{ average?: number, count?: number }} [rating]
 */
export const computeAffinity = (me, other, rating = null) => {
  const match = calculateMatchScore(me, other);
  const overlap = match.matchedTheyTeach.length + match.matchedICanTeach.length;
  const sharedDays = getSharedDays(me, other).length;
  const sharedInterests = getSharedInterests(me, other).length;

  let score = match.score * 0.7;
  score += Math.min(overlap, 4) * 2.5; // up to 10
  score += Math.min(sharedDays, 3) * 2; // up to 6
  score += Math.min(sharedInterests, 2) * 2; // up to 4
  if (me?.course && other?.course && me.course === other.course) score += 2;
  if (rating?.count) score += Math.min(8, ((rating.average || 0) - 3) * 4 + Math.min(rating.count, 4) * 0.5);

  return Math.round(Math.max(0, Math.min(100, score)));
};

/**
 * Why two students fit, in plain words. Leave out the skills where a slip
 * already shows them.
 * @returns {string[]}
 */
export const getMatchReasons = (me, other, rating = null, { skills = true } = {}) => {
  const reasons = [];
  const match = calculateMatchScore(me, other);
  if (skills && match.matchedTheyTeach.length) reasons.push(`Teaches ${joinWords(match.matchedTheyTeach, 2)}, which you want to learn`);
  if (skills && match.matchedICanTeach.length) reasons.push(`Wants to learn ${joinWords(match.matchedICanTeach, 2)}, which you teach`);
  const days = getSharedDays(me, other);
  if (days.length) reasons.push(`You’re both free on ${joinWords(days, 3)}`);
  const interests = getSharedInterests(me, other);
  if (interests.length) reasons.push(`You both like ${joinWords(interests, 2)}`);
  if (rating?.count && rating.average >= 4.5) reasons.push(`Rated ${rating.average.toFixed(1)} by ${pluralize(rating.count, 'student')}`);
  if (me?.course && other?.course && me.course === other.course) reasons.push('You’re on the same course');
  return reasons;
};

/**
 * Discover-page filtering with richer options than filterAndSortStudents.
 *
 * @param {object[]} students
 * @param {object} options
 * @param {string} [options.searchQuery]
 * @param {string} [options.selectedSkill]   teaching skill or 'All'
 * @param {string} [options.category]        skill category or 'All'
 * @param {(skill: string) => string} [options.categorize]
 * @param {string} [options.course]          course or 'All'
 * @param {string} [options.year]            year prefix or 'All'
 * @param {string} [options.day]             availability day or 'Any'
 * @param {string} [options.wantsSkill]      skill the student wants to learn, or 'All'
 * @param {'all'|'two-way'|'any-match'|'can-teach'} [options.matchType]  'can-teach' = they teach something you want
 * @param {boolean} [options.savedOnly]
 * @param {string[]} [options.savedIds]
 * @param {'best'|'affinity'|'rating'|'xp'|'newest'|'name'} [options.sortBy]
 * @param {Map<string, {average:number,count:number}>} [options.ratings]
 * @param {Map<string, number>} [options.xpByUid]
 * @param {object} [options.currentUserProfile]
 */
export const advancedFilterStudents = (students = [], options = {}) => {
  const {
    searchQuery = '',
    selectedSkill = 'All',
    category = 'All',
    categorize = null,
    course = 'All',
    year = 'All',
    day = 'Any',
    matchType = 'all',
    wantsSkill = 'All',
    savedOnly = false,
    savedIds = [],
    sortBy = 'best',
    ratings = new Map(),
    xpByUid = new Map(),
    currentUserProfile = null,
  } = options;

  const base = filterAndSortStudents(students, { searchQuery, selectedSkill, currentUserProfile });
  const saved = new Set(savedIds);
  const wantsTarget = wantsSkill && wantsSkill !== 'All' ? String(wantsSkill).trim().toLowerCase() : '';

  const filtered = base
    .map((s) => {
      const rating = ratings.get(s.uid) || null;
      return {
        ...s,
        rating,
        xp: xpByUid.get(s.uid) || 0,
        affinity: computeAffinity(currentUserProfile, s, rating),
      };
    })
    .filter((s) => {
      if (savedOnly && !saved.has(s.uid)) return false;
      if (course !== 'All' && s.course !== course) return false;
      if (year !== 'All' && !String(s.year || '').startsWith(year)) return false;
      if (day !== 'Any' && !(s.availability?.days || []).includes(day)) return false;
      if (matchType === 'two-way' && !s.isTwoWay) return false;
      if (matchType === 'any-match' && s.matchScore === 0) return false;
      if (matchType === 'can-teach' && !(s.matchedTheyTeach || []).length) return false;
      if (wantsTarget && !(s.skillsToLearn || []).some((skill) => String(skill).toLowerCase() === wantsTarget)) return false;
      if (category !== 'All' && typeof categorize === 'function') {
        if (!(s.skillsToTeach || []).some((skill) => categorize(skill) === category)) return false;
      }
      return true;
    });

  const byName = (a, b) => (a.fullName || '').localeCompare(b.fullName || '');
  const sorters = {
    best: (a, b) => b.matchScore - a.matchScore || b.affinity - a.affinity || byName(a, b),
    affinity: (a, b) => b.affinity - a.affinity || byName(a, b),
    rating: (a, b) => (b.rating?.average || 0) - (a.rating?.average || 0) || (b.rating?.count || 0) - (a.rating?.count || 0) || byName(a, b),
    xp: (a, b) => b.xp - a.xp || byName(a, b),
    newest: (a, b) => (toMillisLoose(b.createdAt) - toMillisLoose(a.createdAt)) || byName(a, b),
    name: byName,
  };
  return filtered.sort(sorters[sortBy] || sorters.best);
};

const toMillisLoose = (value) => {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
};
