/**
 * Skill Swap - application constants and demo data.
 */

export const APP_NAME = 'Skill Swap';
export const HERO_TAGLINE = 'Find Skills. Share Skills. Grow Together.';

export const SPRINT_INFO = {
  currentSprint: 'Sprint 12',
  theme: 'Real-time Collaboration, Reputation & Release',
  version: '1.0.0',
};

// Sign-up is open to any college email on one of these domain endings.
// firestore.rules enforces the same list on the server.
export const ALLOWED_EMAIL_SUFFIXES = ['.edu.in', '.ac.in', '.edu'];
export const ALLOWED_EMAIL_HINT = '.edu.in, .ac.in or .edu';
export const EMAIL_PLACEHOLDER = 'you@yourcollege.edu.in';

// Demo and seed accounts live on this domain.
export const DEMO_EMAIL_DOMAIN = '@mountcarmeluniversity.edu.in';

// Display names for college domains we know. Anything else shows its domain.
export const KNOWN_COLLEGES = {
  'mountcarmeluniversity.edu.in': 'Mount Carmel University',
  'samplecollege.ac.in': 'Sample College',
};

// Administrator Configuration & Role Access
export const ADMIN_CONFIG = {
  email: `admin${DEMO_EMAIL_DOMAIN}`,
  displayName: 'Administrator',
  role: 'admin',
  department: 'Skill Swap moderation',
  demoPassword: 'admin',
};

const COLLEGE_EMAIL_RE = /^[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+(?:edu\.in|ac\.in|edu)$/;

/**
 * True for a college email address (domain ends in .edu.in, .ac.in or .edu).
 * @param {string} email
 * @returns {boolean}
 */
export const isValidCollegeEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  return COLLEGE_EMAIL_RE.test(email.trim().toLowerCase());
};

/** The college part of an email, e.g. "mountcarmeluniversity.edu.in". */
export const collegeDomain = (email = '') => {
  const at = String(email).trim().toLowerCase().lastIndexOf('@');
  return at === -1 ? '' : String(email).trim().toLowerCase().slice(at + 1);
};

/** A readable college name for an email or domain. */
export const collegeLabel = (emailOrDomain = '') => {
  const domain = String(emailOrDomain).includes('@') ? collegeDomain(emailOrDomain) : String(emailOrDomain).toLowerCase();
  return KNOWN_COLLEGES[domain] || domain;
};


// Requested Skill Categories
export const SKILL_CATEGORIES = [
  'All',
  'Programming',
  'Design',
  'Languages',
  'Photography',
  'Music',
  'Fitness',
  'Academics',
  'Other',
];

// Courses offered in the profile dropdowns
export const COURSES = [
  'BCA (Bachelor of Computer Applications)',
  'B.Sc Computer Science & Mathematics',
  'B.Sc Data Science & AI',
  'B.Sc Biotechnology & Chemistry',
  'B.Com (Regular / Honors)',
  'BBA (Business Administration)',
  'BA Journalism & Mass Communication',
  'BA Psychology & English Literature',
  'BA Economics & Political Science',
  'B.Tech / B.E. (Engineering)',
  'MCA (Master of Computer Applications)',
  'M.Sc Data Science',
  'M.Com (Master of Commerce)',
  'MBA (Business Administration)',
  'MA (Master of Arts)',
  'Other',
];

export const NAV_LINKS = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Discover', path: '/discover' },
  { name: 'Requests', path: '/requests' },
  { name: 'Profile', path: '/profile' },
];

// Sample students used in demo mode
export const SAMPLE_STUDENTS = [
  {
    id: 'mcc-101',
    name: 'Ananya Sharma',
    avatar: 'AS',
    course: 'BCA (Bachelor of Computer Applications)',
    year: '3rd Year',
    department: 'Computer Science',
    bio: 'Frontend enthusiast passionate about React and JavaScript. Looking to learn product design principles and Figma.',
    teaches: ['Python', 'React.js', 'Web Development'],
    wants: ['UI/UX Design', 'Figma', 'Graphic Design'],
    category: 'Programming',
    matchScore: 98,
    availability: 'Mon & Thu after 4:30 PM',
    rating: 4.9,
    swapsCompleted: 6,
  },
  {
    id: 'mcc-102',
    name: 'Pooja Hegde',
    avatar: 'PH',
    course: 'BA Journalism & Mass Communication',
    year: '2nd Year',
    department: 'Media Studies',
    bio: 'Freelance UI/UX designer and design lead for the college magazine. Want to learn Python for data analysis.',
    teaches: ['UI/UX Design', 'Figma', 'Adobe Illustrator'],
    wants: ['Python', 'SQL Basics', 'Data Analysis'],
    category: 'Design',
    matchScore: 96,
    availability: 'Tue & Fri 3:30 - 5:00 PM',
    rating: 5.0,
    swapsCompleted: 8,
  },
  {
    id: 'mcc-103',
    name: 'Diya Krishnan',
    avatar: 'DK',
    course: 'B.Sc Data Science & AI',
    year: '3rd Year',
    department: 'Data Science',
    bio: 'Love applied statistics and machine learning algorithms. Eager to learn conversational French for study abroad.',
    teaches: ['Statistics', 'Machine Learning', 'R Programming'],
    wants: ['French', 'Spanish', 'Public Speaking'],
    category: 'Academics',
    matchScore: 89,
    availability: 'Weekends & Wed after 4 PM',
    rating: 4.8,
    swapsCompleted: 4,
  },
  {
    id: 'mcc-104',
    name: 'Rhea Fernandes',
    avatar: 'RF',
    course: 'BA Psychology & English Literature',
    year: '2nd Year',
    department: 'Humanities',
    bio: 'DALF B2 certified French speaker and literature enthusiast. Want to learn digital photography and portrait lighting.',
    teaches: ['French (Conversational)', 'Creative Writing', 'Public Speaking'],
    wants: ['Digital Photography', 'Lightroom Editing', 'Guitar'],
    category: 'Languages',
    matchScore: 92,
    availability: 'Mon to Wed 4:00 - 5:30 PM',
    rating: 5.0,
    swapsCompleted: 5,
  },
  {
    id: 'mcc-105',
    name: 'Tanvi Nair',
    avatar: 'TN',
    course: 'B.Com (Regular / Honors)',
    year: '1st Year',
    department: 'Commerce',
    bio: 'Campus photography club secretary. Shoot on Sony Alpha. Looking to learn financial modeling and Excel dashboards.',
    teaches: ['Digital Photography', 'Lightroom & Photoshop', 'Mobile Photography'],
    wants: ['Financial Modeling', 'Excel Macros', 'Public Speaking'],
    category: 'Photography',
    matchScore: 85,
    availability: 'Friday afternoons & Saturdays',
    rating: 4.9,
    swapsCompleted: 7,
  },
  {
    id: 'mcc-106',
    name: 'Kavya Raman',
    avatar: 'KR',
    course: 'B.Sc Biotechnology & Chemistry',
    year: '2nd Year',
    department: 'Life Sciences',
    bio: 'Acoustic guitar player for 6 years and member of the college cultural band. Want to learn power yoga and mindfulness breathwork.',
    teaches: ['Acoustic Guitar', 'Music Theory', 'Ukulele Basics'],
    wants: ['Yoga', 'Calisthenics', 'Stress Management'],
    category: 'Music',
    matchScore: 91,
    availability: 'Tue & Thu 5:00 - 6:30 PM',
    rating: 4.7,
    swapsCompleted: 3,
  },
  {
    id: 'mcc-107',
    name: 'Sneha Joseph',
    avatar: 'SJ',
    course: 'BBA (Business Administration)',
    year: '3rd Year',
    department: 'Management',
    bio: 'Certified yoga instructor and track athlete. Looking for someone to tutor me in business statistics and calculus.',
    teaches: ['Hatha Yoga', 'Core Fitness & Calisthenics', 'Nutrition Basics'],
    wants: ['Business Statistics', 'Financial Accounting', 'Python'],
    category: 'Fitness',
    matchScore: 87,
    availability: 'Mornings 7:00 - 8:30 AM & Weekends',
    rating: 4.9,
    swapsCompleted: 9,
  },
  {
    id: 'mcc-108',
    name: 'Meera Varma',
    avatar: 'MV',
    course: 'BA Economics & Political Science',
    year: '3rd Year',
    department: 'Economics',
    bio: 'Debating society captain and model UN delegate. Want to learn video editing for social impact campaigns.',
    teaches: ['Public Speaking', 'Debate Strategy', 'Microeconomics'],
    wants: ['Video Editing', 'Premiere Pro', 'Canva Pro'],
    category: 'Other',
    matchScore: 94,
    availability: 'Mon & Fri 4:00 - 6:00 PM',
    rating: 5.0,
    swapsCompleted: 11,
  },
];
