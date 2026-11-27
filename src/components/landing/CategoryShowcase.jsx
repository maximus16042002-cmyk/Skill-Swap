import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Code2, 
  Palette, 
  Languages, 
  Camera, 
  Music, 
  Dumbbell, 
  GraduationCap, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';

const CategoryShowcase = () => {
  const categories = [
    {
      name: 'Programming',
      icon: Code2,
      skills: ['Python', 'React.js', 'JavaScript', 'SQL Databases', 'HTML/CSS'],
      color: 'brand',
      count: '18+ Skills',
    },
    {
      name: 'Design',
      icon: Palette,
      skills: ['UI/UX Design', 'Figma', 'Graphic Design', 'Adobe Photoshop', 'Canva'],
      color: 'carmel',
      count: '14+ Skills',
    },
    {
      name: 'Languages',
      icon: Languages,
      skills: ['French', 'Spanish', 'German', 'Japanese', 'Korean'],
      color: 'sky',
      count: '9+ Languages',
    },
    {
      name: 'Photography',
      icon: Camera,
      skills: ['DSLR Camera', 'Lightroom', 'Portrait Lighting', 'Photo Editing', 'Street Shoot'],
      color: 'amber',
      count: '11+ Skills',
    },
    {
      name: 'Music',
      icon: Music,
      skills: ['Acoustic Guitar', 'Keyboard/Piano', 'Vocal Training', 'Music Production', 'Ukulele'],
      color: 'rose',
      count: '8+ Skills',
    },
    {
      name: 'Fitness',
      icon: Dumbbell,
      skills: ['Hatha Yoga', 'Calisthenics', 'Core Strength', 'Aerobics', 'Posture & Stretch'],
      color: 'emerald',
      count: '10+ Skills',
    },
    {
      name: 'Academics',
      icon: GraduationCap,
      skills: ['Applied Statistics', 'Calculus', 'Financial Accounting', 'Biochemistry', 'Microeconomics'],
      color: 'gold',
      count: '20+ Subjects',
    },
    {
      name: 'Other',
      icon: Sparkles,
      skills: ['Public Speaking', 'Debate Coaching', 'Video Editing', 'Chess Tactics', 'Creative Writing'],
      color: 'slate',
      count: '15+ Skills',
    },
  ];

  return (
    <section className="py-24 bg-white dark:bg-slate-950 border-y border-slate-200/80 dark:border-slate-800 transition-colors relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/80 border border-brand-200/80 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold mb-3 shadow-2xs">
              <span>Campus Catalog</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              Popular Skill Categories
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 text-base leading-relaxed">
              Find peers offering practical knowledge across technical, creative, academic, and personal domains.
            </p>
          </div>

          <div>
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 hover:border-brand-500/30 transition-all shadow-xs group"
            >
              <span>Explore all skills directory</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Categories Bento Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <div
                key={idx}
                className="group flex flex-col justify-between p-6 rounded-3xl bg-slate-50/70 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 hover:border-brand-500/40 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 group-hover:scale-105 group-hover:bg-brand-50 dark:group-hover:bg-brand-950/70 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-all duration-300 flex items-center justify-center shadow-xs">
                      <Icon size={22} />
                    </div>
                    <Badge variant={cat.color} size="sm">
                      {cat.count}
                    </Badge>
                  </div>

                  <h3 className="text-lg font-black text-slate-900 dark:text-white mb-3 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {cat.name}
                  </h3>

                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {cat.skills.slice(0, 3).map((s, i) => (
                      <span
                        key={i}
                        className="text-[11px] font-medium bg-white dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-white/5"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <Link
                  to={`/discover`}
                  className="pt-4 border-t border-slate-200/60 dark:border-white/5 text-xs font-bold text-brand-600 dark:text-brand-400 group-hover:text-brand-700 dark:hover:text-brand-300 flex items-center justify-between"
                >
                  <span>Explore {cat.name}</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default CategoryShowcase;
