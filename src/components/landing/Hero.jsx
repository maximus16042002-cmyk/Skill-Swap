import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Compass } from 'lucide-react';
import Button from '../common/Button';
import { ALLOWED_EMAIL_HINT } from '../../utils/constants';

const ExampleStudent = ({ initials, name, course, offers, seeks, tone }) => (
  <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
    <div className="flex items-center gap-3">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${tone}`}>
        {initials}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-100">{name}</p>
        <p className="text-xs text-slate-400">{course}</p>
      </div>
    </div>
    <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
      <div>
        <dt className="text-xs text-slate-400">Offers</dt>
        <dd className="font-medium text-slate-100">{offers}</dd>
      </div>
      <div>
        <dt className="text-xs text-slate-400">Seeks</dt>
        <dd className="font-medium text-slate-100">{seeks}</dd>
      </div>
    </dl>
  </div>
);

const Hero = () => {
  return (
    <section className="bg-slate-950 pt-14 pb-20 text-slate-100 md:pt-20 md:pb-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        <div className="lg:col-span-7">
          <p className="mb-4 text-sm text-slate-400">For college students</p>

          <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Find Skills. Share Skills.
          </h1>

          <p className="mb-8 max-w-xl text-lg leading-relaxed text-slate-300">
            Skill Swap pairs college students who can teach each other. You teach something you know, they teach something you want to learn. No money involved.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/register" className="w-full sm:w-auto">
              <Button size="lg" className="w-full border-0 bg-brand-600 text-white hover:bg-brand-500 sm:w-auto">
                Get Started
              </Button>
            </Link>
            <Link to="/discover" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full border-slate-600 text-white hover:bg-white/10 sm:w-auto">
                <Compass size={18} />
                Explore Skills
              </Button>
            </Link>
          </div>

          <p className="mt-6 text-sm text-slate-400">
            Free. Sign up with a college email (ending in {ALLOWED_EMAIL_HINT}).
          </p>
        </div>

        <div className="lg:col-span-5">
          <p className="mb-3 text-sm font-medium text-slate-300">An example of a two-way match</p>
          <div className="space-y-2">
            <ExampleStudent
              initials="AS"
              name="Ananya Sharma"
              course="BCA, 3rd year"
              offers="Python, React"
              seeks="UI/UX, Figma"
              tone="bg-brand-600"
            />
            <div className="flex items-center justify-center gap-2 py-1 text-sm text-gold-400">
              <ArrowLeftRight size={16} aria-hidden="true" />
              <span>Each teaches what the other wants</span>
            </div>
            <ExampleStudent
              initials="PH"
              name="Pooja Hegde"
              course="BA Journalism, 2nd year"
              offers="UI/UX, Figma"
              seeks="Python, React"
              tone="bg-carmel-600"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
