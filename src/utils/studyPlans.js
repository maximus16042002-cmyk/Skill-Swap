/**
 * Ready-made study plans, picked by topic. Three topics have a plan of their
 * own and everything else gets the same general outline.
 */
import { normalizeSkill } from './matching.js';

const PLANS = [
  {
    words: ['python', 'pandas', 'numpy'],
    phrases: ['data science', 'data analysis', 'data analytics'],
    title: 'Python for Beginners & Data Science',
    weeks: [
      ['The basics', 'Variables, loops, functions and lists.'],
      ['Working with data', 'Dictionaries, sets, reading files and handling errors.'],
      ['NumPy and Pandas', 'Clean up a table, reshape it and save it as a CSV.'],
      ['A small project', 'Write a script that answers one question, then have someone review it.'],
    ],
  },
  {
    words: ['react', 'javascript', 'frontend', 'web'],
    phrases: ['front end'],
    title: 'React & Web Development',
    weeks: [
      ['Components and props', 'Split a page into parts and pass data between them.'],
      ['State and hooks', 'useState, useEffect and your first hook.'],
      ['Pages and data', 'Move between pages, load data, and show loading and errors.'],
      ['A small app', 'Build something you’d use yourself and put it online.'],
    ],
  },
  {
    words: ['figma', 'ui', 'ux'],
    phrases: ['product design', 'interface design'],
    title: 'UI/UX Design with Figma',
    weeks: [
      ['Layout', 'Frames, grids, type, colour and auto layout.'],
      ['Components', 'Buttons and fields you can reuse, with their different states.'],
      ['A working prototype', 'Link your screens together and watch someone try them.'],
    ],
  },
];

const GENERAL = [
  ['The basics', 'What the words mean, what you need, and the first easy wins.'],
  ['Practice', 'Do small exercises together and ask about whatever feels hard.'],
  ['The harder parts', 'Work through one real example, step by step.'],
  ['Make something', 'Finish a small piece of your own, then teach a bit of it back.'],
];

const wordsIn = (text) => normalizeSkill(text).split(/[^\p{L}\p{N}+#]+/u).filter(Boolean);

/** Every word of `part` starts a word of `whole`, so "pyth" finds Python but "c" doesn't find Acting. */
const covers = (whole, part) => part.length > 0
  && part.every((p) => whole.some((w) => w === p || (p.length > 2 && w.startsWith(p))));

/**
 * @param {string} topic whatever the student typed
 * @returns {{ topic: string, title: string, weeks: string[][], teaches: (skill: string) => boolean }}
 */
export const planFor = (topic) => {
  const wanted = wordsIn(topic);
  const text = wanted.join(' ');
  const known = PLANS.find((p) => p.words.some((w) => wanted.includes(w)) || p.phrases.some((w) => text.includes(w)));
  const covered = known ? [...known.words, ...wordsIn(known.title)] : [];
  return {
    topic: topic.trim(),
    title: known ? known.title : `A general plan for ${topic.trim()}`,
    weeks: known ? known.weeks : GENERAL,
    teaches: (skill) => {
      const has = wordsIn(skill);
      return covers(has, wanted) || covers(wanted, has) || covers(covered, has);
    },
  };
};
