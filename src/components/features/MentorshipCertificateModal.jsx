import React, { useRef } from 'react';
import { Award, Printer, X } from 'lucide-react';
import { APP_NAME } from '../../utils/constants';

const MentorshipCertificateModal = ({ isOpen, onClose, studentProfile, levelInfo, xp, completedSessionsCount = 0 }) => {
  const certRef = useRef(null);

  if (!isOpen || !studentProfile) return null;

  const madeOn = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const skills = (studentProfile.skillsToTeach || []).slice(0, 4).join(', ');
  const studies = [studentProfile.course, studentProfile.year].filter(Boolean).join(', ');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Peer Mentorship Certificate"
      tabIndex={0}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 my-8">
        {/* Hidden when printing */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <Award className="h-6 w-6 text-amber-500" />
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Peer Mentorship Certificate
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              type="button"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2 text-sm font-bold text-white shadow-md transition hover:from-amber-600 hover:to-amber-700"
            >
              <Printer size={16} /> Print / Save as PDF
            </button>
            <button
              onClick={onClose}
              type="button"
              aria-label="Close certificate dialog"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-10" ref={certRef}>
          <div className="relative overflow-hidden rounded-xl border-8 border-double border-amber-600/30 bg-gradient-to-br from-amber-50/40 via-white to-slate-50 p-8 sm:p-12 text-center text-slate-800 shadow-inner dark:bg-slate-950 dark:text-slate-100">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04]">
              <Award className="h-96 w-96 text-amber-900" />
            </div>

            <div className="relative space-y-2">
              <div className="flex justify-center items-center gap-2 mb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-800 text-white font-black text-xl shadow">
                  SS
                </span>
                <span className="text-xs font-black text-brand-800 dark:text-brand-300">
                  {APP_NAME}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                Certificate of Peer Mentorship
              </h1>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                A summary of one student's activity on {APP_NAME}
              </p>
            </div>

            <div className="my-8 h-0.5 w-32 mx-auto bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

            <div className="relative space-y-4">
              <h2 className="text-3xl sm:text-4xl font-black text-brand-900 dark:text-brand-200 tracking-tight font-serif">
                {studentProfile.fullName}
              </h2>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
                {studies}
              </p>
              {skills && (
                <div className="inline-block rounded-lg bg-amber-500/10 px-4 py-1.5 border border-amber-500/20 text-sm font-bold text-amber-800 dark:text-amber-300">
                  Can teach {skills}
                </div>
              )}
            </div>

            <div className="relative my-8 grid grid-cols-3 gap-4 border-y border-amber-200/60 py-4 dark:border-slate-800 max-w-lg mx-auto">
              <div>
                <p className="text-[10px] font-bold text-slate-400">Completed sessions</p>
                <p className="text-lg font-black text-slate-800 dark:text-white">{completedSessionsCount}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400">Level</p>
                <p className="text-lg font-black text-amber-600 dark:text-amber-400">{levelInfo?.name}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400">Points</p>
                <p className="text-lg font-black text-brand-600 dark:text-brand-300">{xp?.total || 0} XP</p>
              </div>
            </div>

            <div className="relative mt-12 px-4 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-slate-700 dark:text-slate-300">Made by {APP_NAME} on {madeOn}, from the student's own account.</p>
              <p className="mt-1">No college has issued or checked it.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MentorshipCertificateModal;
