/**
 * Skill Swap - Profile helpers (pure)
 */

/**
 * Computes actual profile completion percentage based on real profile data
 *
 * Criteria (100% total):
 * - Full Name: 15%
 * - Course: 15%
 * - Year: 15%
 * - Bio (non-empty, >= 10 chars): 15%
 * - At least one teaching skill: 15%
 * - At least one learning goal: 15%
 * - At least one interest or availability preferred time: 10%
 *
 * @param {object} profile
 * @returns {number} Integer percentage between 0 and 100
 */
export const calculateProfileCompletion = (profile) => {
  if (!profile) return 0;

  let score = 0;

  if (profile.fullName && profile.fullName.trim().length >= 2) score += 15;
  if (profile.course && profile.course.trim().length > 0) score += 15;
  if (profile.year && profile.year.trim().length > 0) score += 15;
  if (profile.bio && profile.bio.trim().length >= 10) score += 15;
  if (Array.isArray(profile.skillsToTeach) && profile.skillsToTeach.length > 0) score += 15;
  if (Array.isArray(profile.skillsToLearn) && profile.skillsToLearn.length > 0) score += 15;

  const hasInterests = Array.isArray(profile.interests) && profile.interests.length > 0;
  const hasAvailability = profile.availability && (
    (Array.isArray(profile.availability.days) && profile.availability.days.length > 0) ||
    Boolean(profile.availability.preferredTime?.trim())
  );
  if (hasInterests || hasAvailability) score += 10;

  return Math.min(100, score);
};

/**
 * Checklist rendered on the dashboard and profile editor.
 * @returns {{ id: string, label: string, done: boolean, weight: number }[]}
 */
export const getProfileChecklist = (profile) => {
  const p = profile || {};
  const days = p.availability?.days || [];
  return [
    { id: 'basics', label: 'Add your name, course and year', done: Boolean(p.fullName?.trim() && p.course && p.year), weight: 45 },
    { id: 'bio', label: 'Write a short bio (10+ characters)', done: Boolean(p.bio && p.bio.trim().length >= 10), weight: 15 },
    { id: 'teach', label: 'List a skill you can teach', done: (p.skillsToTeach || []).length > 0, weight: 15 },
    { id: 'learn', label: 'Add a skill you want to learn', done: (p.skillsToLearn || []).length > 0, weight: 15 },
    { id: 'availability', label: 'Share interests or campus availability', done: (p.interests || []).length > 0 || days.length > 0 || Boolean(p.availability?.preferredTime?.trim()), weight: 10 },
  ];
};

export const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const ACADEMIC_YEARS = [
  '1st Year (Sem 1-2)',
  '2nd Year (Sem 3-4)',
  '3rd Year (Sem 5-6)',
  'Postgraduate (PG Sem 1-4)',
];

/** Demo profiles (bundled sample data) have ids like "mcc-101". */
export const isDemoProfile = (profileOrUid) => {
  const uid = typeof profileOrUid === 'string' ? profileOrUid : profileOrUid?.uid;
  return typeof uid === 'string' && /^mcc-\d+$/.test(uid);
};
