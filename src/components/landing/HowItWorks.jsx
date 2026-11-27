import React from 'react';
import { Compass, Users, ArrowLeftRight } from 'lucide-react';
import Card from '../common/Card';

const HowItWorks = () => {
  const steps = [
    {
      step: '01',
      icon: Compass,
      name: 'Discover',
      tagline: 'Search Skills Across Campus',
      description: 'Explore skills taught by fellow Mount Carmel College students or post what you want to learn this semester.',
    },
    {
      step: '02',
      icon: Users,
      name: 'Connect',
      tagline: 'Find Complementary Peers',
      description: 'Identify classmates whose teaching strengths align with your learning goals and send an exchange proposal.',
    },
    {
      step: '03',
      icon: ArrowLeftRight,
      name: 'Exchange',
      tagline: 'Trade Knowledge For Free',
      description: 'Meet in-person at college study spaces or online. Teach your skill, learn theirs, and level up together with zero cost.',
    },
  ];

  return (
    <section className="py-24 bg-white dark:bg-slate-950 border-y border-slate-200/80 dark:border-slate-800 transition-colors relative overflow-hidden">
      {/* Subtle ambient lighting */}
      <div className="absolute top-1/2 left-0 w-80 h-80 bg-brand-500/10 dark:bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 right-0 w-80 h-80 bg-carmel-500/10 dark:bg-carmel-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/80 border border-brand-200/80 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold mb-4 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
            <span>Simple 3-Step Barter Flow</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            How Skill Swap Works
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300 text-base leading-relaxed">
            A frictionless barter cycle designed around college life, allowing students to exchange valuable talents without financial barriers.
          </p>
        </div>

        {/* 3 Steps Bento Grid (Inspo numbered-triplet archetype) */}
        <div className="grid md:grid-cols-3 gap-8 relative">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            const accentColors = [
              { iconBg: 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 ring-brand-500/30', badge: 'text-brand-600 dark:text-brand-400', link: 'text-brand-600 dark:text-brand-400' },
              { iconBg: 'bg-carmel-50 dark:bg-carmel-950/60 text-carmel-600 dark:text-carmel-400 ring-carmel-500/30', badge: 'text-carmel-600 dark:text-carmel-400', link: 'text-carmel-600 dark:text-carmel-400' },
              { iconBg: 'bg-gold-50 dark:bg-gold-950/60 text-gold-600 dark:text-gold-400 ring-gold-500/30', badge: 'text-gold-600 dark:text-gold-400', link: 'text-gold-600 dark:text-gold-400' },
            ][idx];

            return (
              <div 
                key={idx} 
                className="group relative flex flex-col justify-between p-8 rounded-3xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 hover:border-brand-500/50 dark:hover:border-brand-500/40 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div>
                  <div className="flex items-center justify-between mb-7">
                    <div className={`w-14 h-14 rounded-2xl ${accentColors.iconBg} ring-1 border border-slate-200/60 dark:border-white/10 flex items-center justify-center font-bold shadow-sm group-hover:scale-105 transition-all duration-300`}>
                      <Icon size={26} />
                    </div>
                    <span className="font-mono text-3xl font-black text-slate-300 dark:text-slate-700 select-none">
                      {item.step}
                    </span>
                  </div>

                  <div className="mb-2">
                    <span className={`font-mono text-[11px] font-bold uppercase tracking-wider ${accentColors.badge} block mb-1`}>
                      Step {item.step}
                    </span>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                      {item.name}
                    </h3>
                  </div>

                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    {item.tagline}
                  </p>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className={`mt-8 pt-4 border-t border-slate-200/60 dark:border-white/5 flex items-center text-xs font-semibold ${accentColors.link} group-hover:translate-x-1 transition-transform`}>
                  Part of the Skill Swap Cycle →
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default HowItWorks;
