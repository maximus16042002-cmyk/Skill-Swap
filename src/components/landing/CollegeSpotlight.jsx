import React from 'react';
import { GraduationCap, ShieldCheck, MapPin, Sparkles, Building2 } from 'lucide-react';
import Card from '../common/Card';
import { COLLEGE_NAME } from '../../utils/constants';

const CollegeSpotlight = () => {
  return (
    <section className="py-24 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 transition-colors relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        
        <div className="bg-slate-900/90 backdrop-blur-xl rounded-3xl border border-white/10 shadow-xl overflow-hidden">
          <div className="grid lg:grid-cols-12 gap-8 items-center p-8 sm:p-12 lg:p-14">
            
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-950/80 border border-brand-800 text-brand-300 text-xs font-semibold shadow-2xs">
                <GraduationCap size={15} className="text-gold-400" />
                <span>Exclusively for {COLLEGE_NAME}</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                Crafted Exclusively For The Mount Carmel Student Community
              </h2>

              <p className="text-slate-300 text-base leading-relaxed">
                Unlike open public platforms where you interact with strangers, Skill Swap is built specifically for the students of {COLLEGE_NAME}. We provide a trusted, secure, and familiar environment to collaborate with your fellow Carmelite peers.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-800/60 border border-white/5">
                  <ShieldCheck size={20} className="text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-100">Verified Campus Access</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                       Restricted to MCC student accounts, ensuring authentic peer exchanges.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-800/60 border border-white/5">
                  <MapPin size={20} className="text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-100">In-Person Campus Hubs</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Coordinate study sessions at the college library, quadrangle, or cafeteria.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-800/60 border border-white/5">
                  <Building2 size={20} className="text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-100">Cross-Department Synergy</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Bridge Computer Science, Commerce, Media, and Life Sciences for unique skill blends.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-800/60 border border-white/5">
                  <Sparkles size={20} className="text-gold-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-100">Zero Monetary Cost</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Pure barter economy: exchange one hour of your skill for one hour of theirs.
                    </p>
                  </div>
                </div>

              </div>

            </div>

            {/* Right Graphic / Campus Card */}
            <div className="lg:col-span-5">
              <div className="bg-gradient-to-br from-slate-900 via-brand-950 to-slate-900 rounded-3xl p-7 text-white shadow-2xl border border-white/10 space-y-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-brand-500/20 rounded-full blur-2xl pointer-events-none" />
                
                <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-200">
                      MCC Campus Network
                    </span>
                  </div>
                  <span className="text-xs text-brand-300 font-mono">ASE Mini-Project</span>
                </div>

                <div className="space-y-3 relative z-10">
                  <h3 className="text-xl font-black tracking-tight leading-snug">
                    Learn together, right here on campus.
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    "Skill Swap turns our Mount Carmel campus into a decentralized, collaborative learning exchange where every student is both a mentor and a learner."
                  </p>
                </div>

                <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-4 text-center relative z-10">
                  <div className="p-3 bg-white/10 rounded-2xl border border-white/10 backdrop-blur-xs">
                    <p className="text-2xl font-black font-mono">100%</p>
                    <p className="text-[10px] text-brand-200 uppercase tracking-wider font-semibold mt-0.5">Carmelite Network</p>
                  </div>
                  <div className="p-3 bg-white/10 rounded-2xl border border-white/10 backdrop-blur-xs">
                    <p className="text-2xl font-black font-mono">₹0</p>
                    <p className="text-[10px] text-brand-200 uppercase tracking-wider font-semibold mt-0.5">Cost Per Swap</p>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};

export default CollegeSpotlight;
