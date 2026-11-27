import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Repeat, GraduationCap, CheckCircle2, Compass } from 'lucide-react';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { COLLEGE_NAME, HERO_TAGLINE } from '../../utils/constants';

const Hero = () => {
  return (
    <section className="relative overflow-hidden pt-12 pb-24 md:pt-20 md:pb-32 bg-gradient-to-b from-brand-950/20 via-slate-950 to-slate-950 text-slate-100 transition-colors">
      {/* Background collegiate radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-tr from-brand-600/15 via-carmel-600/15 to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Headline, Description & CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left">
            
            {/* Campus exclusivity pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-carmel-800/60 text-carmel-300 text-xs font-semibold mb-6 shadow-sm backdrop-blur-md">
              <GraduationCap size={15} className="text-gold-400" />
              <span>{COLLEGE_NAME} • Official Peer Skill Exchange</span>
              <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.08] mb-6">
              Find Skills. <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-brand-300 to-carmel-400">Share Skills.</span> Grow Together.
            </h1>

            {/* Short explanation */}
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 mb-8 leading-relaxed font-normal">
              Skill Swap connects Mount Carmel College students for mutual peer-to-peer learning. Teach what you excel at, learn what you're curious about — with zero money exchanged.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 mb-10">
              <Link to="/register" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto shadow-lg shadow-brand-900/50 bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white border-0">
                  Get Started
                  <ArrowRight size={18} />
                </Button>
              </Link>
              <Link to="/discover" className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full sm:w-auto border-white/20 hover:bg-white/10 text-white">
                  <Compass size={18} />
                  Explore Skills
                </Button>
              </Link>
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-y-2.5 gap-x-6 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-gold-400" /> 100% Free Peer Learning
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-gold-400" /> Mount Carmel College Students Only
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-gold-400" /> Direct Skill-for-Skill Trade
              </span>
            </div>
          </div>

          {/* Right Column: Visual Skill Exchange Preview Between Two Students */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Outer soft glow border */}
              <div className="absolute -inset-1 bg-gradient-to-r from-brand-600 via-carmel-600 to-gold-500 rounded-3xl blur-xl opacity-40" />
              
              <div className="relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-2xl p-6 sm:p-7 space-y-5">
                
                {/* Header of Visual Preview */}
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase">
                      Live Exchange Pairing
                    </span>
                  </div>
                  <Badge variant="emerald" size="sm" className="font-bold">
                    98% Match Compatibility
                  </Badge>
                </div>

                {/* Student A Card Preview */}
                <div className="bg-slate-50/90 dark:bg-slate-800/80 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-700/80 hover:border-brand-400 dark:hover:border-brand-500 transition-colors">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white font-black flex items-center justify-center text-xs shadow-xs ring-1 ring-gold-500/30">
                        AS
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Ananya Sharma</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">BCA • 3rd Year (Computer Science)</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Offers</span>
                      <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800">
                        Python & React.js
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Seeks</span>
                      <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold bg-carmel-50 dark:bg-carmel-950/70 text-carmel-700 dark:text-carmel-300 border border-carmel-200/80 dark:border-carmel-800">
                        UI/UX & Figma
                      </span>
                    </div>
                  </div>
                </div>

                {/* Swap Match Connector */}
                <div className="flex items-center justify-center -my-2 relative z-10">
                  <div className="flex items-center gap-2 px-3.5 py-1 bg-white dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700 shadow-md text-xs font-bold text-brand-600 dark:text-brand-400">
                    <Repeat size={14} className="text-gold-500 animate-spin-slow" />
                    <span>Reciprocal Match Identified</span>
                  </div>
                </div>

                {/* Student B Card Preview */}
                <div className="bg-slate-50/90 dark:bg-slate-800/80 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-700/80 hover:border-carmel-400 dark:hover:border-carmel-500 transition-colors">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-carmel-700 to-carmel-500 text-white font-black flex items-center justify-center text-xs shadow-xs ring-1 ring-gold-500/30">
                        PH
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Pooja Hegde</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">BA Journalism • 2nd Year (Design Lead)</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Offers</span>
                      <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold bg-carmel-50 dark:bg-carmel-950/70 text-carmel-700 dark:text-carmel-300 border border-carmel-200/80 dark:border-carmel-800">
                        UI/UX & Figma
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Seeks</span>
                      <span className="inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800">
                        Python & React.js
                      </span>
                    </div>
                  </div>
                </div>

                {/* Summary note */}
                <div className="pt-1 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <Sparkles size={13} className="inline text-gold-500 mr-1" />
                    Complementary skills paired directly without middleman costs.
                  </p>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
