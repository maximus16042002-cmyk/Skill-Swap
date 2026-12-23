import React from 'react';
import ScrollVelocity from './ScrollVelocity';
import { ALL_CATALOG_SKILLS, SKILL_CATEGORY_NAMES } from '../../utils/skillCatalog';

// Every other skill goes in each row, so both rows mix subjects.
const top = ALL_CATALOG_SKILLS.filter((_, i) => i % 2 === 0);
const rest = ALL_CATALOG_SKILLS.filter((_, i) => i % 2 === 1);
const bottom = [...rest.slice(rest.length >> 1), ...rest.slice(0, rest.length >> 1)];

const Skills = () => (
  <section className="border-y border-line bg-paper py-16 sm:py-24" aria-labelledby="skills-title">
    <div className="wrap">
      <h2 id="skills-title" className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3.25rem]">{ALL_CATALOG_SKILLS.length} skills to start from</h2>
      <p className="mt-4 max-w-[40rem] text-lg text-muted sm:text-xl">
        {SKILL_CATEGORY_NAMES.slice(0, -1).join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase())} and {SKILL_CATEGORY_NAMES[SKILL_CATEGORY_NAMES.length - 1].toLowerCase()}. If yours isn’t here, type it in.
      </p>
    </div>
    <div className="mt-9 sm:mt-12">
      <ScrollVelocity velocity={70} className="text-get-text">{top.map((s) => <span key={s}>{s}</span>)}</ScrollVelocity>
      <ScrollVelocity velocity={-70} className="text-give-text">{bottom.map((s) => <span key={s}>{s}</span>)}</ScrollVelocity>
    </div>
  </section>
);

export default Skills;
