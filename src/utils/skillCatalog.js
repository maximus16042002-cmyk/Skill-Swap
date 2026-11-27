/**
 * Skill Swap - Skill catalog
 * Powers autocomplete suggestions and groups free-text skills into categories
 * for Discover filters and campus trend charts. Students can still enter any
 * skill; unknown skills fall into "Other".
 */

export const SKILL_CATALOG = {
  Programming: {
    color: 'brand',
    icon: 'Code2',
    skills: [
      'Python', 'JavaScript', 'React.js', 'Web Development', 'Java', 'C++', 'C Programming',
      'SQL Basics', 'Node.js', 'Flutter', 'Android Development', 'Git & GitHub',
      'Data Structures', 'Machine Learning', 'R Programming', 'HTML & CSS', 'TypeScript',
    ],
    keywords: ['python', 'java', 'script', 'react', 'web', 'code', 'coding', 'program', 'sql', 'node', 'flutter', 'android', 'git', 'html', 'css', 'c++', 'machine learning', 'ml', 'data structure', 'algorithm', 'django', 'api', 'typescript', 'app dev'],
  },
  Design: {
    color: 'violet',
    icon: 'Palette',
    skills: [
      'UI/UX Design', 'Figma', 'Graphic Design', 'Adobe Illustrator', 'Canva Pro',
      'Photoshop', 'Branding', 'Motion Graphics', 'Video Editing', 'Premiere Pro', '3D Modelling',
    ],
    keywords: ['design', 'figma', 'ui', 'ux', 'graphic', 'illustrator', 'canva', 'photoshop', 'brand', 'motion', 'video', 'premiere', 'after effects', 'blender', '3d', 'animation'],
  },
  Languages: {
    color: 'emerald',
    icon: 'Languages',
    skills: [
      'French', 'Spanish', 'German', 'Japanese', 'Korean', 'Kannada', 'Hindi',
      'Tamil', 'English Communication', 'Sign Language',
    ],
    keywords: ['french', 'spanish', 'german', 'japanese', 'korean', 'kannada', 'hindi', 'tamil', 'malayalam', 'english', 'language', 'sign'],
  },
  Photography: {
    color: 'amber',
    icon: 'Camera',
    skills: ['Digital Photography', 'Mobile Photography', 'Lightroom Editing', 'Portrait Lighting', 'Videography'],
    keywords: ['photo', 'camera', 'lightroom', 'portrait', 'videograph', 'shoot', 'dslr'],
  },
  Music: {
    color: 'rose',
    icon: 'Music',
    skills: ['Acoustic Guitar', 'Keyboard', 'Carnatic Vocals', 'Music Theory', 'Ukulele Basics', 'Music Production', 'Singing'],
    keywords: ['guitar', 'music', 'piano', 'keyboard', 'vocal', 'sing', 'ukulele', 'violin', 'drum', 'carnatic', 'hindustani', 'production'],
  },
  Fitness: {
    color: 'lime',
    icon: 'Dumbbell',
    skills: ['Yoga', 'Calisthenics', 'Nutrition Basics', 'Zumba', 'Running', 'Meditation', 'Self Defence'],
    keywords: ['yoga', 'fitness', 'gym', 'calisthenics', 'nutrition', 'zumba', 'dance', 'run', 'meditat', 'mindful', 'self defence', 'sport', 'athlet'],
  },
  Academics: {
    color: 'sky',
    icon: 'BookOpen',
    skills: [
      'Statistics', 'Calculus', 'Financial Accounting', 'Business Statistics', 'Microeconomics',
      'Organic Chemistry', 'Psychology Research', 'Scientific Writing', 'Excel Modeling', 'Financial Modeling',
    ],
    keywords: ['statistic', 'calculus', 'math', 'account', 'econom', 'chemistry', 'biology', 'physics', 'psycholog', 'research', 'excel', 'financ', 'tax', 'law', 'writing'],
  },
  Career: {
    color: 'gold',
    icon: 'Briefcase',
    skills: ['Public Speaking', 'Resume Building', 'Interview Prep', 'Debate', 'Pitch Decks', 'Digital Marketing', 'Content Writing', 'LinkedIn Branding'],
    keywords: ['speak', 'resume', 'interview', 'debate', 'pitch', 'marketing', 'content', 'linkedin', 'leadership', 'communication', 'presentation', 'negotiat', 'entrepreneur'],
  },
};

export const SKILL_CATEGORY_NAMES = Object.keys(SKILL_CATALOG);

export const ALL_CATALOG_SKILLS = Object.values(SKILL_CATALOG).flatMap((c) => c.skills);

/**
 * Best-effort category for a free-text skill.
 * @param {string} skill
 * @returns {string} category name or "Other"
 */
export const categorizeSkill = (skill = '') => {
  const value = String(skill).trim().toLowerCase();
  if (!value) return 'Other';
  for (const [category, meta] of Object.entries(SKILL_CATALOG)) {
    if (meta.skills.some((s) => s.toLowerCase() === value)) return category;
  }
  for (const [category, meta] of Object.entries(SKILL_CATALOG)) {
    if (meta.keywords.some((k) => value.includes(k))) return category;
  }
  return 'Other';
};

/**
 * Autocomplete suggestions, excluding skills the student already listed.
 * @param {string} query
 * @param {string[]} exclude
 * @param {string[]} extra additional skills seen on campus
 */
export const suggestSkills = (query = '', exclude = [], extra = [], limit = 8) => {
  const q = query.trim().toLowerCase();
  const excluded = new Set(exclude.map((s) => s.trim().toLowerCase()));
  const pool = Array.from(new Set([...ALL_CATALOG_SKILLS, ...extra]));
  const ranked = pool
    .filter((s) => !excluded.has(s.toLowerCase()))
    .map((s) => {
      const lower = s.toLowerCase();
      let score = 0;
      if (!q) score = 1;
      else if (lower === q) score = 100;
      else if (lower.startsWith(q)) score = 50;
      else if (lower.split(/[\s/&.-]+/).some((w) => w.startsWith(q))) score = 30;
      else if (lower.includes(q)) score = 10;
      return { s, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.s.localeCompare(b.s));
  return ranked.slice(0, limit).map((x) => x.s);
};

export const PROFICIENCY_LEVELS = [
  { id: 'beginner', label: 'Beginner', short: 'Beg', dots: 1 },
  { id: 'intermediate', label: 'Intermediate', short: 'Int', dots: 2 },
  { id: 'advanced', label: 'Advanced', short: 'Adv', dots: 3 },
  { id: 'expert', label: 'Expert', short: 'Pro', dots: 4 },
];

export const skillLevelKey = (skill = '') => String(skill).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 60);

export const getSkillLevel = (profile, skill) => {
  const levels = profile?.skillLevels || {};
  const id = levels[skillLevelKey(skill)];
  return PROFICIENCY_LEVELS.find((l) => l.id === id) || null;
};
