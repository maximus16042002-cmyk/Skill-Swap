import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import SwapSlip from '../swap/SwapSlip';
import { calculateMatchScore } from '../../utils/matching';
import { firstName } from '../../utils/format';

const PICKED = {
  get: 'border-get bg-get text-get-on',
  give: 'border-give bg-give text-give-on',
};

const SkillPicker = ({ legend, side, skills, picked, onToggle, empty }) => (
  <fieldset>
    <legend className="field-label">{legend}</legend>
    <div className="flex flex-wrap gap-2">
      {skills.map((s) => {
        const on = picked.includes(s);
        return (
          <button
            key={s}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(s)}
            className={`min-h-11 rounded-lg border px-3.5 py-1.5 text-left text-base font-medium leading-tight transition-colors ${on ? PICKED[side] : 'border-edge hover:border-ink'}`}
          >
            {s}
          </button>
        );
      })}
      {!skills.length && <p className="text-base text-muted">{empty}</p>}
    </div>
  </fieldset>
);

/**
 * Fill in the slip: pick what they teach you and what you teach them, add a
 * note, send it. Calls onSubmit({ offeredSkills, requestedSkills, message }).
 */
const SwapRequestModal = ({ open, onClose, title, me, student, onSubmit, submitting }) => {
  const match = useMemo(() => calculateMatchScore(me, student), [me, student]);
  const [offered, setOffered] = useState([]);
  const [requested, setRequested] = useState([]);
  const [message, setMessage] = useState('');

  // Pre-select the overlapping skills each time the dialog opens (not on every
  // live-data refresh, which would wipe the student's choices mid-edit).
  useEffect(() => {
    if (!open) return;
    setOffered(match.matchedICanTeach.length ? match.matchedICanTeach.slice(0, 2) : (me?.skillsToTeach || []).slice(0, 1));
    setRequested(match.matchedTheyTeach.length ? match.matchedTheyTeach.slice(0, 2) : (student?.skillsToTeach || []).slice(0, 1));
    setMessage('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggle = (list, setList) => (skill) =>
    setList(list.includes(skill) ? list.filter((s) => s !== skill) : [...list, skill].slice(0, 10));

  const them = firstName(student?.fullName);
  const starters = [
    ['Friendly', `Hi ${them}! I’d love to learn ${requested[0] || 'from you'}${offered[0] ? ` and can teach you ${offered[0]} in return` : ''}. Free to meet at the library this week?`],
    ['Short', `Hi ${them}, would you like to swap?${offered[0] ? ` I can teach you ${offered[0]}.` : ''}`],
    ['For a project', `Hi! I’m working on a project that needs ${requested[0] || 'your skills'}. I can teach you ${offered[0] || 'something'} in return. Maybe a couple of sessions?`],
  ];

  const canSubmit = offered.length > 0 || requested.length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      footer={(
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSubmit({ offeredSkills: offered, requestedSkills: requested, message })} loading={submitting} disabled={!canSubmit}>
            Send request
          </Button>
        </>
      )}
    >
      <SwapSlip
        them={them}
        get={requested}
        give={offered}
        getHint={`Pick something ${them} can teach you`}
        giveHint="Pick something you’ll teach"
        fill="solid"
      />
      <p className="mt-3 text-base text-muted">{them} sees this slip and your note, then says yes or no.</p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <SkillPicker legend={`${them} teaches you`} side="get" skills={student?.skillsToTeach || []} picked={requested} onToggle={toggle(requested, setRequested)} empty={`${them} hasn’t listed any skills yet.`} />
        <SkillPicker
          legend="You teach"
          side="give"
          skills={me?.skillsToTeach || []}
          picked={offered}
          onToggle={toggle(offered, setOffered)}
          empty={<>You haven’t listed any skills yet. <Link to="/profile?tab=skills" className="text-link">Add one</Link></>}
        />
      </div>

      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="swap-message" className="field-label">Add a note</label>
          {message.length > 800 && <span className="text-sm tabular-nums text-muted">{1000 - message.length} letters left</span>}
        </div>
        <textarea
          id="swap-message"
          rows={4}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={`Say hi to ${them} and suggest when you’re free`}
          className="field resize-none"
        />
        <div className="mt-2 flex flex-wrap items-center gap-x-1 text-base text-muted">
          <span className="mr-1">Start with:</span>
          {starters.map(([name, text]) => (
            <button key={name} type="button" onClick={() => setMessage(text)} className="text-link min-h-11 px-1.5">{name}</button>
          ))}
        </div>
      </div>
    </Modal>
  );
};

export default SwapRequestModal;
