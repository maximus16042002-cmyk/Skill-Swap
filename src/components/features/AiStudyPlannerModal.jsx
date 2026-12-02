import React, { useState } from 'react';
import { Sparkles, ArrowRight, BookOpen, UserCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppData } from '../../context/AppDataContext';
import { normalizeSkill } from '../../utils/matching';
import Avatar from '../ui/Avatar';

const DEFAULT_PLANS = {
  python: {
    title: 'Python for Beginners & Data Science',
    duration: '4 Weeks (2 sessions/week)',
    weeks: [
      { week: 1, topic: 'Syntax, Logic & Control Flow', desc: 'Variables, loops, functions, and list comprehensions.' },
      { week: 2, topic: 'Data Structures & File I/O', desc: 'Dictionaries, sets, file reading, and exception handling.' },
      { week: 3, topic: 'NumPy & Pandas Basics', desc: 'Data cleaning, tabular transformations, and CSV processing.' },
      { week: 4, topic: 'Mini Project & Peer Code Review', desc: 'Build a small analytics script and exchange feedback with a peer mentor.' },
    ],
  },
  react: {
    title: 'Modern React & Web Development',
    duration: '4 Weeks (2 sessions/week)',
    weeks: [
      { week: 1, topic: 'Components, JSX & Props', desc: 'Functional components, modular architecture, and Tailwind CSS styling.' },
      { week: 2, topic: 'State Management & Hooks', desc: 'useState, useEffect, custom hooks, and event handlers.' },
      { week: 3, topic: 'Routing & API Integration', desc: 'React Router v7, fetch/axios, and loading/error states.' },
      { week: 4, topic: 'Interactive Web App Build', desc: 'Construct a collaborative dashboard and deploy to Vercel.' },
    ],
  },
  figma: {
    title: 'UI/UX Design & Prototyping with Figma',
    duration: '3 Weeks (2 sessions/week)',
    weeks: [
      { week: 1, topic: 'Design Principles & Auto Layout', desc: 'Frames, grids, typography, color styles, and responsive auto layout.' },
      { week: 2, topic: 'Component Libraries & Variants', desc: 'Reusable buttons, inputs, interactive component states, and design tokens.' },
      { week: 3, topic: 'Interactive Clickable Prototype', desc: 'Micro-interactions, smart animations, and user testing presentation.' },
    ],
  },
};

const AiStudyPlannerModal = ({ isOpen, onClose }) => {
  const { peers } = useAppData();
  const [skillInput, setSkillInput] = useState('');
  const [activePlan, setActivePlan] = useState(null);
  const [generating, setGenerating] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = (targetTopic = null) => {
    const query = (targetTopic || skillInput).trim().toLowerCase();
    if (!query) return;

    setGenerating(true);
    setTimeout(() => {
      // Find matching template or generate dynamic roadmap
      let matched = null;
      if (query.includes('python') || query.includes('data')) matched = DEFAULT_PLANS.python;
      else if (query.includes('react') || query.includes('web') || query.includes('javascript') || query.includes('frontend')) matched = DEFAULT_PLANS.react;
      else if (query.includes('figma') || query.includes('design') || query.includes('ui') || query.includes('ux')) matched = DEFAULT_PLANS.figma;
      else {
        matched = {
          title: `Personalized Study Syllabus: ${query.toUpperCase()}`,
          duration: '4 Weeks Roadmap',
          weeks: [
            { week: 1, topic: `Foundations of ${query}`, desc: 'Core fundamentals, setup, terminology, and key tools.' },
            { week: 2, topic: `Practical Work & Problem Solving in ${query}`, desc: 'Hands-on practice exercises with direct peer assistance.' },
            { week: 3, topic: `Advanced Techniques & Best Practices`, desc: 'Real-world problem walkthrough and optimization tips.' },
            { week: 4, topic: `Portfolio Project & Knowledge Exchange`, desc: 'Consolidate learnings and teach back a reciprocal topic.' },
          ],
        };
      }

      setActivePlan(matched);
      setGenerating(false);
    }, 450);
  };

  // Find MCC students who teach this topic or related skills
  const matchedMentors = activePlan
    ? peers.filter((peer) =>
        (peer.skillsToTeach || []).some((s) => {
          const norm = normalizeSkill(s);
          return (
            norm.includes(skillInput.toLowerCase()) ||
            skillInput.toLowerCase().includes(norm) ||
            activePlan.title.toLowerCase().includes(norm)
          );
        })
      )
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Study Planner & Roadmap"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-amber-500 to-violet-600 text-white shadow-sm">
              <Sparkles size={16} />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                AI Study Planner & Roadmap
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate a personalized campus learning syllabus and match with peer mentors
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            aria-label="Close AI Study Planner"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Input section */}
        <div className="p-6 space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              What skill or topic do you want to master?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                placeholder="e.g. React.js, Python Data Analysis, Figma, Machine Learning, French..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => handleGenerate()}
                disabled={generating || !skillInput.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 px-5 py-2.5 text-sm font-black text-white shadow transition hover:opacity-90 disabled:opacity-50"
              >
                {generating ? 'Planning...' : 'Generate Roadmap'}
              </button>
            </div>

            {/* Quick suggested chips */}
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
              <span className="text-slate-400 font-medium">Try:</span>
              {['Python', 'React.js', 'Figma Prototyping', 'Public Speaking', 'UI/UX'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setSkillInput(chip);
                    handleGenerate(chip);
                  }}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 font-semibold"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Rendered Roadmap */}
          {activePlan && (
            <div className="space-y-6 animate-fadeIn">
              <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4 dark:border-brand-900/50 dark:bg-brand-950/20">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="text-brand-600 dark:text-brand-400" size={18} />
                    {activePlan.title}
                  </h3>
                  <span className="text-xs font-bold text-brand-600 dark:text-brand-400 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-full border border-brand-200 dark:border-brand-800">
                    {activePlan.duration}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {activePlan.weeks.map((item) => (
                    <div
                      key={item.week}
                      className="flex items-start gap-3 rounded-lg bg-white p-3 shadow-sm border border-slate-100 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-black text-brand-700 dark:bg-brand-900/60 dark:text-brand-300">
                        {item.week}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                          {item.topic}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Matched MCC Peers Section */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <UserCheck size={14} className="text-emerald-500" />
                  Available Student Mentors for this Syllabus ({matchedMentors.length})
                </h4>

                {matchedMentors.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {matchedMentors.slice(0, 4).map((mentor) => (
                      <Link
                        key={mentor.uid}
                        to={`/student/${mentor.uid}`}
                        onClick={onClose}
                        className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:border-brand-400 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 transition group"
                      >
                        <Avatar name={mentor.fullName} uid={mentor.uid} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {mentor.fullName}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {mentor.course}
                          </p>
                          <p className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold truncate mt-0.5">
                            Teaches: {(mentor.skillsToTeach || []).slice(0, 2).join(', ')}
                          </p>
                        </div>
                        <ArrowRight size={14} className="text-slate-400 group-hover:translate-x-1 group-hover:text-brand-600 transition" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No student mentor currently lists this exact keyword. You can propose it on the Discover page or post an announcement!
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiStudyPlannerModal;
