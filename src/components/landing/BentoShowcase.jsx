import React from 'react';
import { 
  Sparkles, 
  ArrowLeftRight, 
  ShieldCheck, 
  MapPin, 
  Clock,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import { COLLEGE_NAME } from '../../utils/constants';

/**
 * Landing page section: a stat row and a 6-tile grid that explains how
 * matching, sign-up, requests and admin moderation work.
 */
const BentoShowcase = () => {
  return (
    <section className="py-24 bg-slate-50/70 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-850 transition-colors relative overflow-hidden">
      
      <div className="absolute top-1/4 right-0 w-96 h-96 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-0 w-96 h-96 bg-carmel-500/10 dark:bg-carmel-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/80 border border-brand-200/80 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold mb-4 shadow-2xs">
            <Sparkles size={14} className="text-gold-400" />
            <span>How it fits together</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15] mb-5">
            How a <span className="text-brand-500 dark:text-brand-400">Reciprocal</span> Skill Exchange
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
            Built for {COLLEGE_NAME}. Instead of asking around in chat groups, you find a match, send a request, and plan the session in one place.
          </p>
        </div>

        <div className="mb-14 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              Tuition Cost
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              ₹0<span className="text-brand-600 dark:text-brand-400 font-sans text-xl">.00</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              No payments. You trade time and skills.
            </p>
          </div>

          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              Account Security
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              100<span className="text-gold-500 font-sans text-xl">%</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Sign-up needs a <strong className="text-slate-700 dark:text-slate-300">@mccblr.edu.in</strong> email.
            </p>
          </div>

          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              Active Domains
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              75
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Skills in the catalog, across tech, design, languages, music and more.
            </p>
          </div>

          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              Matching Engine
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              2-Way
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Scores both directions: what they teach you and what you teach them.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="md:col-span-2 bg-gradient-to-br from-slate-900 via-brand-950 to-slate-900 text-white rounded-3xl p-7 sm:p-9 border border-brand-900/60 shadow-xl flex flex-col justify-between relative overflow-hidden group">
            
            <div className="absolute top-0 right-0 w-80 h-80 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono uppercase tracking-widest text-brand-300 bg-brand-900/70 border border-brand-700/60 px-3 py-1 rounded-full">
                  Matching
                </span>
                <span className="flex items-center gap-1.5 text-xs text-gold-400 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-gold-400 animate-pulse" />
                  Runs in the browser
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3 text-white">
                Two-way matching
              </h3>
              <p className="text-slate-300 text-sm max-w-xl leading-relaxed mb-6">
                The score checks both directions. If A teaches something B wants, that's +50%. If B teaches something A wants, that's another +50%. Both together make a <strong>100% two-way match</strong>.
              </p>
            </div>

            <div className="bg-slate-900/90 rounded-2xl p-4 sm:p-5 border border-brand-800/60 shadow-inner space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="w-10 h-10 rounded-xl bg-brand-600 text-white font-bold flex items-center justify-center text-xs shadow-xs ring-1 ring-gold-500/30">
                    AS
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Ananya Sharma (BCA)</span>
                    <span className="text-[11px] text-slate-400">Offers: Python, React</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-900/60 border border-brand-700 text-brand-300 text-xs font-bold shrink-0">
                  <ArrowLeftRight size={14} className="text-gold-400" />
                  <span>100% match</span>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto sm:text-right sm:flex-row-reverse">
                  <div className="w-10 h-10 rounded-xl bg-carmel-600 text-white font-bold flex items-center justify-center text-xs shadow-xs ring-1 ring-gold-500/30">
                    PR
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Priya Rao (B.Sc Data)</span>
                    <span className="text-[11px] text-slate-400">Offers: UI/UX, Figma</span>
                  </div>
                </div>

              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Both of them learn something, and nobody pays.</span>
                <span className="text-emerald-400 font-semibold">Matched in &lt; 2 minutes</span>
              </div>
            </div>

          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-7 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-5 shadow-2xs">
                <ShieldCheck size={22} />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-emerald-400 font-bold block mb-1">
                Zero Strangers
              </span>
              <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                College email only
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                You can only sign up with a Mount Carmel College email, and you have to verify it before your profile is created.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>@mccblr.edu.in Verified</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-7 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-5 shadow-2xs">
                <Clock size={22} />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-600 dark:text-amber-400 font-bold block mb-1">
                Exchange Workflow
              </span>
              <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Swap requests
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Send a request that says which skills you want to swap. The other student accepts or declines it.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
              <span className="text-amber-600 dark:text-amber-400">Pending</span>
              <span className="text-slate-400">→</span>
              <span className="text-emerald-600 dark:text-emerald-400">Accepted</span>
            </div>
          </div>

          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-7 sm:p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-brand-600 dark:text-brand-400 font-bold">
                  Across departments
                </span>
                <Badge variant="carmel" size="sm">Cross-Faculty</Badge>
              </div>
              <h4 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Meet people outside your course
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg leading-relaxed">
                A BCA student can learn writing from a Journalism student, or Excel from someone in B.Com.
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2 shrink-0">
              <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">BCA</span>
                <span className="text-[10px] text-slate-400">Technology</span>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">B.Sc</span>
                <span className="text-[10px] text-slate-400">Data Science</span>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">B.Com</span>
                <span className="text-[10px] text-slate-400">Commerce</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-7 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-gold-50 dark:bg-gold-950/70 text-gold-600 dark:text-gold-400 flex items-center justify-center mb-5 shadow-2xs">
                <MapPin size={22} />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-gold-600 dark:text-gold-400 font-bold block mb-1">
                Familiar Ground
              </span>
              <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Campus Learning Hubs
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Pick a time and a place on campus, like the library, during free hours.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Or meet online if that's easier.
            </div>
          </div>

          <div className="md:col-span-2 bg-gradient-to-r from-carmel-950/40 via-slate-900 to-brand-950/40 rounded-3xl p-7 sm:p-8 border border-carmel-900/50 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-carmel-400 font-bold">
                  Admin
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-carmel-900/80 text-carmel-200 border border-carmel-700/60">
                  Moderator Console
                </span>
              </div>
              <h4 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Admin console
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg leading-relaxed">
                Admins can see usage charts, override a swap request's status, remove reviews and post announcements.
              </p>
            </div>

            <Link to="/admin/login" className="shrink-0">
              <button
                type="button"
                className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors inline-flex items-center gap-2 shadow-xs"
              >
                <span>Admin Console</span>
                <ArrowRight size={14} />
              </button>
            </Link>
          </div>

        </div>

      </div>
    </section>
  );
};

export default BentoShowcase;
