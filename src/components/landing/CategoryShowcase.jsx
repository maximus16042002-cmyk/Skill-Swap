import React from 'react';
import { Link } from 'react-router-dom';
import { SKILL_CATALOG } from '../../utils/skillCatalog';

const CategoryShowcase = () => {
  const categories = Object.entries(SKILL_CATALOG);

  return (
    <section className="bg-slate-50 py-20 dark:bg-slate-900">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              What students teach
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              The skill catalog you pick from when you set up your profile.
            </p>
          </div>
          <Link
            to="/discover"
            className="text-sm font-semibold text-brand-600 underline-offset-4 hover:underline dark:text-brand-400"
          >
            See all skills
          </Link>
        </div>

        <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map(([name, cat]) => (
            <div key={name}>
              <dt className="flex items-baseline justify-between border-b border-slate-300 pb-2 dark:border-slate-700">
                <span className="font-bold text-slate-900 dark:text-white">{name}</span>
                <span className="text-sm text-slate-500 dark:text-slate-400">{cat.skills.length}</span>
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {cat.skills.slice(0, 5).join(', ')}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default CategoryShowcase;
