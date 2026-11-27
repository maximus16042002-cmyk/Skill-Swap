import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, UserPlus } from 'lucide-react';
import Button from '../common/Button';
import { COLLEGE_NAME } from '../../utils/constants';

const FinalCTA = () => {
  return (
    <section className="py-28 bg-slate-950 text-white relative overflow-hidden border-t border-white/10">
      {/* Radiant Collegiate ambient backdrop glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-5xl h-96 bg-gradient-to-r from-brand-600/25 via-carmel-600/25 to-gold-500/20 blur-3xl pointer-events-none rounded-full" />
      <div className="absolute -bottom-20 left-10 w-72 h-72 bg-gold-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-gold-300 text-xs font-semibold mb-6 backdrop-blur-xs shadow-2xs">
          <Sparkles size={14} className="text-gold-400" />
          <span>Zero Tuition • Peer-to-Peer Barter</span>
        </div>

        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight mb-6 leading-[1.08]">
          Ready to trade your talents at <span className="bg-gradient-to-r from-blue-400 via-brand-300 to-carmel-400 bg-clip-text text-transparent">Mount Carmel</span>?
        </h2>

        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto mb-12 leading-relaxed font-normal">
          Join your fellow {COLLEGE_NAME} peers, discover complementary learning partners, and level up your skill set with zero financial barriers.
        </p>

        {/* Inspo Two-button archetype */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/register" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto bg-gradient-to-r from-brand-600 to-carmel-600 hover:from-brand-500 hover:to-carmel-500 text-white shadow-xl shadow-brand-900/40 hover:shadow-2xl border-0">
              <UserPlus size={18} />
              Create Student Account
              <ArrowRight size={18} />
            </Button>
          </Link>
          <Link to="/discover" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full sm:w-auto bg-white/5 border-white/20 text-slate-200 hover:bg-white/10 hover:text-white backdrop-blur-xs">
              Browse Skill Catalog
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
