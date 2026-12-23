/**
 * Ten example students for the landing page, in the same shape as a real
 * profile so the page can run the app's own matching on them. None of them are
 * real people, and the page says so.
 */
export const EXAMPLE_STUDENTS = [
  { uid: 'example-pooja', avatar: 'orchid', fullName: 'Pooja Hegde', course: 'BA Journalism', year: '2nd year', skillsToTeach: ['Figma', 'UI/UX Design', 'Adobe Illustrator'], skillsToLearn: ['Python', 'SQL Basics'], availability: { days: ['Tue', 'Thu', 'Fri'] } },
  { uid: 'example-rhea', avatar: 'sunset', fullName: 'Rhea Fernandes', course: 'BA Psychology', year: '2nd year', skillsToTeach: ['Public Speaking', 'French'], skillsToLearn: ['React.js', 'Digital Photography', 'Acoustic Guitar'], availability: { days: ['Mon', 'Tue', 'Wed'] } },
  { uid: 'example-meera', avatar: 'aurora', fullName: 'Meera Varma', course: 'BA Economics', year: '3rd year', skillsToTeach: ['Public Speaking', 'Debate'], skillsToLearn: ['Video Editing', 'Python'], availability: { days: ['Mon', 'Fri'] } },
  { uid: 'example-tanvi', avatar: 'gold', fullName: 'Tanvi Nair', course: 'B.Com', year: '1st year', skillsToTeach: ['Digital Photography', 'Lightroom Editing'], skillsToLearn: ['French', 'Excel Modeling'], availability: { days: ['Fri', 'Sat'] } },
  { uid: 'example-kavya', avatar: 'mint', fullName: 'Kavya Raman', course: 'B.Sc Biotechnology', year: '2nd year', skillsToTeach: ['Acoustic Guitar', 'Music Theory'], skillsToLearn: ['Yoga', 'Python'], availability: { days: ['Tue', 'Thu'] } },
  { uid: 'example-sneha', avatar: 'rose', fullName: 'Sneha Joseph', course: 'BBA', year: '3rd year', skillsToTeach: ['Yoga', 'Nutrition Basics'], skillsToLearn: ['Statistics', 'Acoustic Guitar'], availability: { days: ['Mon', 'Wed', 'Sat'] } },
  { uid: 'example-ishita', avatar: 'lagoon', fullName: 'Ishita Rao', course: 'BCA', year: '2nd year', skillsToTeach: ['Figma', 'Video Editing', 'Canva Pro'], skillsToLearn: ['React.js', 'Public Speaking'], availability: { days: ['Thu', 'Fri'] } },
  { uid: 'example-farah', avatar: 'ember', fullName: 'Farah Khan', course: 'B.Com', year: '3rd year', skillsToTeach: ['Excel Modeling', 'Financial Accounting'], skillsToLearn: ['Figma', 'Python'], availability: { days: ['Tue', 'Thu'] } },
  { uid: 'example-nandini', avatar: 'midnight', fullName: 'Nandini Iyer', course: 'M.Sc Data Science', year: '1st year', skillsToTeach: ['Python', 'SQL Basics'], skillsToLearn: ['Japanese', 'Figma'], availability: { days: ['Wed', 'Fri'] } },
  { uid: 'example-diya', avatar: 'ocean', fullName: 'Diya Krishnan', course: 'B.Sc Data Science', year: '3rd year', skillsToTeach: ['Statistics', 'Machine Learning'], skillsToLearn: ['French', 'Public Speaking', 'Python'], availability: { days: ['Wed', 'Sat'] } },
];

const every = (key) => [...new Set(EXAMPLE_STUDENTS.flatMap((s) => s[key]))].sort((a, b) => a.localeCompare(b));

/** What a visitor can pick on each side: only skills one of the ten can answer. */
export const CAN_LEARN = every('skillsToTeach');
export const CAN_TEACH = every('skillsToLearn');
