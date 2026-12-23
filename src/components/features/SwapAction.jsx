import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Check } from 'lucide-react';
import Button from '../common/Button';
import { buttonClass } from '../common/buttonStyles';

export const SaveButton = ({ student, saved, onToggle }) => (
  <button
    type="button"
    onClick={() => onToggle(student)}
    className={buttonClass({ variant: 'ghost', className: 'px-3' })}
    aria-label={saved ? `Saved. Remove ${student.fullName}` : `Save ${student.fullName}`}
    aria-pressed={saved}
  >
    {saved ? <BookmarkCheck size={19} aria-hidden="true" /> : <Bookmark size={19} aria-hidden="true" />}
    {saved ? 'Saved' : 'Save'}
  </button>
);

/** What you can do about this student right now. `relation` is your latest open request with them. */
const SwapAction = ({ student, relation = null, onRequest, saved = false, onToggleSave }) => {
  if (student.isDemo) return <p className="text-base text-muted">Sample profile</p>;
  const main = 'flex-1 sm:flex-none';
  return (
    <>
      {relation?.status === 'accepted' ? (
        <Link to={`/messages/${relation.id}`} className={buttonClass({ className: main })}>Message</Link>
      ) : relation?.direction === 'received' ? (
        <Link to="/requests" className={buttonClass({ className: main })}>Answer request</Link>
      ) : relation?.direction === 'sent' ? (
        <p className={`flex min-h-11 items-center justify-center gap-1.5 px-1 text-base font-semibold ${main}`}><Check size={18} aria-hidden="true" /> Request sent</p>
      ) : (
        <Button onClick={() => onRequest(student)} className={main}>Request swap</Button>
      )}
      {onToggleSave && <SaveButton student={student} saved={saved} onToggle={onToggleSave} />}
    </>
  );
};

export default SwapAction;
