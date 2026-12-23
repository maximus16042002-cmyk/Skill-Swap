import React from 'react';
import Modal from '../ui/Modal';
import Logo from '../ui/Logo';
import Button from '../common/Button';
import { SwapArrow } from '../swap/SwapSlip';
import { APP_NAME } from '../../utils/constants';
import { joinWords } from '../../utils/format';

const Fact = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-base text-muted">{label}</dt>
    <dd className="mt-0.5 text-2xl font-bold leading-tight tabular-nums [overflow-wrap:anywhere] sm:text-3xl">{children}</dd>
  </div>
);

/** One printable page. The paper stays white in dark mode, and printing leaves the rest of the site out. */
const MentorshipCertificateModal = ({ isOpen, onClose, studentProfile, levelInfo, xp, completedSessionsCount = 0 }) => {
  const madeOn = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const skills = (studentProfile?.skillsToTeach || []).slice(0, 4);
  const studies = [studentProfile?.course, studentProfile?.year].filter(Boolean).join(', ');

  return (
    <Modal
      open={isOpen && Boolean(studentProfile)}
      onClose={onClose}
      size="xl"
      title="Peer Mentorship Certificate"
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button onClick={() => window.print()}>Print or save as PDF</Button>
        </>
      )}
    >
      {studentProfile && (
        <article className="light print-sheet flex flex-col rounded-lg border border-edge bg-paper p-6 text-ink sm:aspect-[297/200] sm:p-12">
          <Logo />
          <div className="mt-10 sm:mt-auto">
            <h3 className="text-xl font-bold sm:text-2xl">Certificate of Peer Mentorship</h3>
            <p className="text-base text-muted">A summary of one student’s activity on {APP_NAME}</p>
            <p className="mt-6 text-[2.5rem] font-bold leading-[1.02] [overflow-wrap:anywhere] sm:text-6xl">{studentProfile.fullName}</p>
            {studies && <p className="mt-2.5 text-lg">{studies}</p>}
          </div>
          {skills.length > 0 && <SwapArrow side="give" who="Can teach" what={joinWords(skills)} size="lg" className="mt-7" />}
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:mt-auto sm:grid-cols-3">
            <Fact label="Completed sessions">{completedSessionsCount}</Fact>
            <Fact label="Level">{levelInfo?.name}</Fact>
            <Fact label="Points">{xp?.total || 0} XP</Fact>
          </dl>
          <p className="mt-8 border-t border-line pt-4 text-[15px] leading-snug text-muted sm:mt-auto">
            Made by {APP_NAME} on {madeOn}, from the student’s own account. No college has issued or checked it.
          </p>
        </article>
      )}
    </Modal>
  );
};

export default MentorshipCertificateModal;
