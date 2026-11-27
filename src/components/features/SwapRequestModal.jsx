import React, { useEffect, useMemo, useState } from 'react';
import { Send, ArrowLeftRight, Check, Wand2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import Avatar from '../ui/Avatar';
import { firstName } from '../../utils/format';
import { calculateMatchScore } from '../../utils/matching';

const ToggleChip = ({ label, selected, onClick, tone }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={selected}
    className={`chip ${selected
      ? tone === 'carmel'
        ? 'border-carmel-400 bg-carmel-600 text-white shadow-glow-carmel'
        : 'border-brand-400 bg-brand-600 text-white shadow-glow-brand'
      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-white/20'}`}
  >
    {selected && <Check size={12} />} {label}
  </button>
);

/**
 * Lets the sender pick exactly which skills they'll teach and learn, and write
 * a note (with smart templates). Calls onSubmit({ offeredSkills, requestedSkills, message }).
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

  const toggle = (list, setList, skill) =>
    setList(list.includes(skill) ? list.filter((s) => s !== skill) : [...list, skill].slice(0, 10));

  const templates = [
    `Hi ${firstName(student?.fullName)}! I'd love to learn ${requested[0] || 'from you'}${offered[0] ? ` and can teach you ${offered[0]} in return` : ''}. Free to meet at the library this week?`,
    `Hey ${firstName(student?.fullName)} 👋 Your profile caught my eye — want to set up a swap? ${offered[0] ? `I've got ${offered[0]} covered for you.` : ''}`,
    `Hi! I'm working on a project that needs ${requested[0] || 'your skills'}. Happy to return the favour${offered[0] ? ` with ${offered[0]}` : ''} — a couple of sessions maybe?`,
  ];

  const canSubmit = offered.length > 0 || requested.length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Choose what you'll exchange — they'll see exactly what you're proposing."
      icon={ArrowLeftRight}
      size="lg"
      footer={(
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSubmit({ offeredSkills: offered, requestedSkills: requested, message })} loading={submitting} disabled={!canSubmit}>
            <Send size={16} /> Send proposal
          </Button>
        </>
      )}
    >
      <div className="mb-5 flex items-center justify-center gap-4 rounded-2xl bg-gradient-to-r from-brand-50 via-white to-carmel-50 p-4 dark:from-brand-500/10 dark:via-transparent dark:to-carmel-500/10">
        <div className="flex flex-col items-center gap-1">
          <Avatar name={me?.fullName} uid={me?.uid} avatarId={me?.avatar} size="lg" />
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">You</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-600 shadow-card dark:bg-slate-800 dark:text-brand-300">
            <ArrowLeftRight size={18} />
          </span>
          {match.score > 0 && <span className="mt-1 text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">{match.score}% match</span>}
        </div>
        <div className="flex flex-col items-center gap-1">
          <Avatar name={student?.fullName} uid={student?.uid} avatarId={student?.avatar} size="lg" />
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{firstName(student?.fullName)}</span>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className="field-label">You'll teach</p>
          <div className="flex flex-wrap gap-1.5">
            {(me?.skillsToTeach || []).map((s) => (
              <ToggleChip key={s} label={s} selected={offered.includes(s)} onClick={() => toggle(offered, setOffered, s)} />
            ))}
            {!(me?.skillsToTeach || []).length && <p className="text-xs text-slate-500">Add teaching skills on your profile to offer something in return.</p>}
          </div>
        </div>
        <div>
          <p className="field-label">You'll learn</p>
          <div className="flex flex-wrap gap-1.5">
            {(student?.skillsToTeach || []).map((s) => (
              <ToggleChip key={s} label={s} tone="carmel" selected={requested.includes(s)} onClick={() => toggle(requested, setRequested, s)} />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="swap-message" className="field-label mb-0">Personal note</label>
          <span className={`text-[11px] font-semibold tabular-nums ${message.length > 900 ? 'text-amber-500' : 'text-slate-400'}`}>{message.length}/1000</span>
        </div>
        <textarea
          id="swap-message"
          rows={4}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={`Say hi to ${firstName(student?.fullName)} and suggest when you're free…`}
          className="field resize-none"
        />
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400"><Wand2 size={12} /> Quick start:</span>
          {templates.map((t, i) => (
            <button key={i} type="button" onClick={() => setMessage(t)} className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-brand-300 hover:text-brand-600 dark:border-white/10 dark:text-slate-300 dark:hover:border-brand-400/40 dark:hover:text-brand-300">
              {['Friendly', 'Casual', 'Project-focused'][i]}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
};

export default SwapRequestModal;
