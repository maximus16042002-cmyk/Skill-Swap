import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../common/Button';
import { COLLEGE_NAME } from '../../utils/constants';

const FinalCTA = () => {
  return (
    <section className="border-t border-slate-800 bg-slate-950 py-20 text-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
          Want to swap skills at Mount Carmel?
        </h2>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-300">
          Sign up with your {COLLEGE_NAME} email, add what you can teach and what you want to learn, and find someone to swap with.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/register" className="w-full sm:w-auto">
            <Button size="lg" className="w-full border-0 bg-brand-600 text-white hover:bg-brand-500 sm:w-auto">
              Create Student Account
            </Button>
          </Link>
          <Link to="/discover" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full border-slate-600 text-slate-200 hover:bg-white/10 hover:text-white sm:w-auto">
              Browse skills
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
