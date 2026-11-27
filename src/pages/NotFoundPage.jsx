import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import Button from '../components/common/Button';
import { Home, HelpCircle } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center py-16 px-4 relative overflow-hidden">
        {/* Collegiate ambient atmospheric glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-brand-600/15 via-carmel-600/15 to-gold-500/15 blur-3xl pointer-events-none rounded-full" />

        <div className="max-w-md w-full text-center space-y-6 relative z-10 bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-8 sm:p-10 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/80 text-brand-600 dark:text-brand-400 border border-brand-200/60 dark:border-brand-800 flex items-center justify-center mx-auto shadow-sm">
            <HelpCircle size={32} />
          </div>
          <span className="font-mono text-xs uppercase tracking-widest text-slate-400 dark:text-slate-500 block">
            Error Code 404
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Page Not Found
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            The requested page does not exist or may have been moved. Return to the Skill Swap campus directory.
          </p>
          <div className="pt-2 flex justify-center">
            <Link to="/">
              <Button size="md" variant="primary" className="shadow-md shadow-brand-500/20">
                <Home size={16} />
                Return to Campus Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};

export default NotFoundPage;
