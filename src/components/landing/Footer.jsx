import React from 'react';
import { Link } from 'react-router-dom';
import { Repeat, Heart, GraduationCap } from 'lucide-react';
import { APP_NAME, COLLEGE_NAME, SPRINT_INFO } from '../../utils/constants';

const Footer = () => {
  return (
    <footer className="bg-slate-950 text-slate-400 py-16 border-t border-slate-850 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-850">
          
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white font-bold text-lg group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 flex items-center justify-center text-white shadow-md shadow-brand-900/40 ring-1 ring-gold-500/30 group-hover:scale-105 transition-transform">
                <Repeat size={20} className="group-hover:rotate-180 transition-transform duration-500 text-gold-300" />
              </div>
              <span className="tracking-tight text-xl font-black">{APP_NAME}</span>
            </Link>
            
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              A peer-to-peer student skill exchange barter network engineered exclusively for the students of {COLLEGE_NAME} (Bengaluru).
            </p>

            <div className="inline-flex items-center gap-2 text-xs text-brand-300 font-mono bg-white/5 px-3 py-1.5 rounded-xl border border-white/10 backdrop-blur-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{SPRINT_INFO.currentSprint}</span>
              <span>•</span>
              <span>Inspo UI Architecture</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4">
              Platform Pages
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home Overview
                </Link>
              </li>
              <li>
                <Link to="/discover" className="hover:text-white transition-colors">
                  Discover Skills & Peers
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/requests" className="hover:text-white transition-colors">
                  Swap Requests
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition-colors">
                  My Profile
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-amber-400 text-slate-400 transition-colors flex items-center gap-1.5">
                  <span>Admin Console</span>
                  <span className="text-[10px] bg-rose-900/60 text-rose-300 px-1.5 py-0.5 rounded font-mono">
                    Staff
                  </span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Academic & College Details */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4">
              Academic Context
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="font-semibold text-slate-300">{COLLEGE_NAME}</li>
              <li>Agile Software Engineering (ASE)</li>
              <li>Individual Mini-Project (5th Semester)</li>
              <li>2-Week Development Cycle</li>
              <li className="pt-2 text-slate-500">
                Exclusive to enrolled students with official college credentials.
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} {APP_NAME}. Crafted for {COLLEGE_NAME} students.</p>
          <p className="flex items-center gap-1.5">
            Built with <Heart size={13} className="text-rose-500 fill-rose-500" /> following Agile Software Engineering principles
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
