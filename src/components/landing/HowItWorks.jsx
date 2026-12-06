import React from 'react';

const steps = [
  {
    name: 'Add your skills',
    description: 'List what you can teach and what you want to learn this semester.',
  },
  {
    name: 'Send a swap request',
    description: 'Find someone who teaches what you want and wants what you teach. They accept or decline.',
  },
  {
    name: 'Meet and learn',
    description: 'Plan a session on campus or online. You teach your skill, they teach theirs, then you review each other.',
  },
];

const HowItWorks = () => {
  return (
    <section className="border-y border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          How Skill Swap Works
        </h2>

        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {steps.map((step, idx) => (
            <li key={step.name} className="border-t-2 border-brand-600 pt-5">
              <span className="text-sm font-semibold text-brand-600 dark:text-brand-400">Step {idx + 1}</span>
              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{step.name}</h3>
              <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default HowItWorks;
