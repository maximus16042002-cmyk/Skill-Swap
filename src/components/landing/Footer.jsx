import React from 'react';
import { Link } from 'react-router-dom';
import { Repeat } from 'lucide-react';
import { APP_NAME, COLLEGE_NAME } from '../../utils/constants';

const Footer = () => {
  return (
    <footer className="bg-slate-950 text-slate-400 py-16 border-t border-slate-850 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-850">
          
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white font-bold text-lg group">
              <div className="w-10 h-10 rounded-2xl bg-brand-600 flex items-center justify-center text-white">
                <Repeat size={20} className="text-gold-300" />
              </div>
              <span className="tracking-tight text-xl font-black">{APP_NAME}</span>
            </Link>
            
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              A skill exchange app for students of {COLLEGE_NAME}, Bengaluru.
            </p>

          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-200 mb-4">
              Pages
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/discover" className="hover:text-white transition-colors">
                  Discover
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition-colors">
                  Dashboard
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
                <Link to="/admin/login" className="hover:text-white transition-colors">
                  Admin login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-200 mb-4">
              About
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Built as a 5th semester mini-project for the Agile Software Engineering course at {COLLEGE_NAME}. Sign-up needs a college email.
            </p>
          </div>

        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} {APP_NAME}. Made for {COLLEGE_NAME} students.</p>        </div>
      </div>
    </footer>
  );
};

export default Footer;
