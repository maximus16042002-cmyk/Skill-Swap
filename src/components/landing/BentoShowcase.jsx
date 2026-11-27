import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowLeftRight, 
  ShieldCheck, 
  GraduationCap, 
  Repeat, 
  CheckCircle2, 
  MapPin, 
  Zap, 
  Layers, 
  Users2,
  Clock,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import { COLLEGE_NAME } from '../../utils/constants';

/**
 * BentoShowcase Component
 * Architectural UI component inspired by Inspo MCP Bento-Grid & Stat-Row archetypes.
 * Features an asymmetric 6-tile bento layout with an interactive reciprocal matching demonstration.
 */
const BentoShowcase = () => {
  const [activeTab, setActiveTab] = useState('match');

  return (
    <section className="py-24 bg-slate-50/70 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-850 transition-colors relative overflow-hidden">
      
      {/* Subtle ambient lighting */}
      <div className="absolute top-1/4 right-0 w-96 h-96 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-0 w-96 h-96 bg-carmel-500/10 dark:bg-carmel-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/80 border border-brand-200/80 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold mb-4 shadow-2xs">
            <Sparkles size={14} className="text-gold-400" />
            <span>Collegiate Campus Architecture</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15] mb-5">
            The Anatomy of a <span className="text-brand-500 dark:text-brand-400">Reciprocal</span> Skill Exchange
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
            Engineered exclusively for {COLLEGE_NAME}. We replace noisy chat groups with a structured barter economy, verified peer matching, and transparent exchange proposals.
          </p>
        </div>

        {/* 1. Inspo-Style Hairline Stat Row */}
        <div className="mb-14 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
              Tuition Cost
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              ₹0<span className="text-brand-600 dark:text-brand-400 font-sans text-xl">.00</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Strictly non-monetary. 1 hour of mentoring = 1 hour of learning.
            </p>
          </div>

          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
              Account Security
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              100<span className="text-gold-500 font-sans text-xl">%</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Locked to official <strong className="text-slate-700 dark:text-slate-300">@mccblr.edu.in</strong> student credentials.
            </p>
          </div>

          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
              Active Domains
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              40<span className="text-carmel-500 font-sans text-xl">+</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Spanning Tech, Business Analytics, Design, Languages, and Media.
            </p>
          </div>

          <div className="p-6 sm:p-7 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
              Matching Engine
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
              2-Way
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Deterministic mutual overlap scoring for balanced partnerships.
            </p>
          </div>
        </div>

        {/* 2. Asymmetric Bento Grid (6 Irregular Tiles) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Tile 1: Lead Card (Spans 2 columns on desktop) */}
          <div className="md:col-span-2 bg-gradient-to-br from-slate-900 via-brand-950 to-slate-900 text-white rounded-3xl p-7 sm:p-9 border border-brand-900/60 shadow-xl flex flex-col justify-between relative overflow-hidden group">
            
            <div className="absolute top-0 right-0 w-80 h-80 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono uppercase tracking-widest text-brand-300 bg-brand-900/70 border border-brand-700/60 px-3 py-1 rounded-full">
                  Lead Architecture • Core Match Engine
                </span>
                <span className="flex items-center gap-1.5 text-xs text-gold-400 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-gold-400 animate-pulse" />
                  Live Deterministic Engine
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3 text-white">
                Two-Way Reciprocal Compatibility
              </h3>
              <p className="text-slate-300 text-sm max-w-xl leading-relaxed mb-6">
                Our algorithm evaluates both directions simultaneously. When Student A offers what Student B needs (+50%), and Student B offers what Student A needs (+50%), the platform highlights an exact <strong>100% Two-Way Synergy</strong>.
              </p>
            </div>

            {/* Simulated Live Pair Exchange Box */}
            <div className="bg-slate-900/90 rounded-2xl p-4 sm:p-5 border border-brand-800/60 shadow-inner space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                
                {/* Student A */}
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="w-10 h-10 rounded-xl bg-brand-600 text-white font-bold flex items-center justify-center text-xs shadow-xs ring-1 ring-gold-500/30">
                    AS
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Ananya Sharma (BCA)</span>
                    <span className="text-[11px] text-slate-400">Offers: Python, React</span>
                  </div>
                </div>

                {/* Exchange Icon */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-900/60 border border-brand-700 text-brand-300 text-xs font-bold shrink-0">
                  <ArrowLeftRight size={14} className="text-gold-400" />
                  <span>100% Mutual Synergy</span>
                </div>

                {/* Student B */}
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
                <span>Outcome: Both students learn without spending ₹1 in coaching fees.</span>
                <span className="text-emerald-400 font-semibold">Matched in &lt; 2 minutes</span>
              </div>
            </div>

          </div>

          {/* Tile 2: Domain Lockdown (1 column) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-7 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-5 shadow-2xs">
                <ShieldCheck size={22} />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-emerald-400 font-bold block mb-1">
                Zero Strangers
              </span>
              <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Campus-Gated Security
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign-up is permanently restricted to official Mount Carmel College email IDs. Every student profile is authentic, accountable, and verified on campus.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>@mccblr.edu.in Verified</span>
            </div>
          </div>

          {/* Tile 3: Structured Proposal Lifecycle (1 column) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-7 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-5 shadow-2xs">
                <Clock size={22} />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-600 dark:text-amber-400 font-bold block mb-1">
                Exchange Workflow
              </span>
              <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Formal Request Lifecycle
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Send targeted swap requests with customized session goals. Review incoming proposals with 1-click Accept or Decline actions, eliminating ghosting.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
              <span className="text-amber-600 dark:text-amber-400">Pending</span>
              <span className="text-slate-400">→</span>
              <span className="text-emerald-600 dark:text-emerald-400">Accepted</span>
            </div>
          </div>

          {/* Tile 4: Cross-Department Bridges (Spans 2 columns) */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-7 sm:p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-brand-600 dark:text-brand-400 font-bold">
                  Interdepartmental Synergy
                </span>
                <Badge variant="carmel" size="sm">Cross-Faculty</Badge>
              </div>
              <h4 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Breaking Academic Silos Across Campus
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg leading-relaxed">
                Connect BCA coders with Journalism writers, B.Com accountants with Psychology researchers, and Data Scientists with digital creators.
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

          {/* Tile 5: Physical Campus Study Hubs (1 column) */}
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
                Coordinate in-person study slots at the Mount Carmel Central Library, Golden Jubilee block, or the quadrangle during free hours.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Safe, vibrant, on-campus peer learning.
            </div>
          </div>

          {/* Tile 6: Faculty & Administrative Oversight (Spans 2 columns) */}
          <div className="md:col-span-2 bg-gradient-to-r from-carmel-950/40 via-slate-900 to-brand-950/40 rounded-3xl p-7 sm:p-8 border border-carmel-900/50 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-carmel-400 font-bold">
                  Administrative Supervision
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-carmel-900/80 text-carmel-200 border border-carmel-700/60">
                  Moderator Console
                </span>
              </div>
              <h4 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                College Administration & Moderation
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg leading-relaxed">
                Department supervisors and administrators retain override controls to maintain decorum, resolve disputes, and analyze peer exchange metrics.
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
