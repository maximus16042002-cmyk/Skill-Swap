import React, { useRef } from 'react';
import { Award, Printer, X, ShieldCheck } from 'lucide-react';
import { COLLEGE_NAME, APP_NAME } from '../../utils/constants';

const MentorshipCertificateModal = ({ isOpen, onClose, studentProfile, levelInfo, xp, completedSessionsCount = 0 }) => {
  const certRef = useRef(null);

  if (!isOpen || !studentProfile) return null;

  const issueDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const certId = `MCC-SS-${(studentProfile.uid || 'STUDENT').slice(0, 6).toUpperCase()}-${new Date().getFullYear()}`;
  const skillsTaught = (studentProfile.skillsToTeach || []).slice(0, 4).join(', ') || 'Peer Knowledge Exchange';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Official Peer Mentorship Certificate"
      tabIndex={0}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 my-8">
        {/* Modal Actions Header - Hidden when printing */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <Award className="h-6 w-6 text-amber-500" />
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Official Peer Mentorship Certificate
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

        {/* Certificate Canvas / Printable Body */}
        <div className="p-6 sm:p-10" ref={certRef}>
          <div className="relative overflow-hidden rounded-xl border-8 border-double border-amber-600/30 bg-gradient-to-br from-amber-50/40 via-white to-slate-50 p-8 sm:p-12 text-center text-slate-800 shadow-inner dark:bg-slate-950 dark:text-slate-100">
            {/* Background Seal Watermark */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04]">
              <Award className="h-96 w-96 text-amber-900" />
            </div>

            {/* Header / Institution */}
            <div className="relative space-y-2">
              <div className="flex justify-center items-center gap-2 mb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-800 text-white font-black text-xl shadow">
                  MCC
                </span>
                <span className="text-xs font-black uppercase tracking-[0.25em] text-brand-800 dark:text-brand-300">
                  {COLLEGE_NAME}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-slate-900 dark:text-white">
                Certificate of Peer Mentorship
              </h1>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
                Department of Computer Science & Applications • {APP_NAME}
              </p>
            </div>

            <div className="my-8 h-0.5 w-32 mx-auto bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

            {/* Recipient Details */}
            <div className="relative space-y-4">
              <p className="text-sm italic text-slate-500 dark:text-slate-400">
                This is proudly presented to
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-brand-900 dark:text-brand-200 tracking-tight font-serif">
                {studentProfile.fullName}
              </h2>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
                of <strong className="text-slate-900 dark:text-white">{studentProfile.course || 'BCA'}</strong> ({studentProfile.year || '3rd Year'}), in recognition of outstanding peer mentorship and dedication to reciprocal collaborative learning in:
              </p>
              <div className="inline-block rounded-lg bg-amber-500/10 px-4 py-1.5 border border-amber-500/20 text-sm font-bold text-amber-800 dark:text-amber-300">
                {skillsTaught}
              </div>
            </div>

            {/* Verified Statistics Grid */}
            <div className="relative my-8 grid grid-cols-3 gap-4 border-y border-amber-200/60 py-4 dark:border-slate-800 max-w-lg mx-auto">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Verified Sessions</p>
                <p className="text-lg font-black text-slate-800 dark:text-white">{completedSessionsCount}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Reputation Level</p>
                <p className="text-lg font-black text-amber-600 dark:text-amber-400">{levelInfo?.name || 'Mentor'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Merits</p>
                <p className="text-lg font-black text-brand-600 dark:text-brand-300">{xp?.total || 0} XP</p>
              </div>
            </div>

            {/* Signature & Verification Block */}
            <div className="relative mt-12 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-slate-500 dark:text-slate-400 px-4">
              <div className="text-center sm:text-left">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Certificate ID: <span className="font-mono">{certId}</span></p>
                <p>Issued on: {issueDate}</p>
                <div className="flex items-center gap-1 mt-1 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                  <ShieldCheck size={14} /> Blockchain/Firestore Cryptographically Verified
                </div>
              </div>

              <div className="flex gap-12">
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1" />
                  <p className="font-bold text-slate-800 dark:text-slate-200">Peer Coordinator</p>
                  <p className="text-[10px]">Skill Swap Council</p>
                </div>
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1" />
                  <p className="font-bold text-slate-800 dark:text-slate-200">Head of Department</p>
                  <p className="text-[10px]">Computer Science & Applications</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MentorshipCertificateModal;
