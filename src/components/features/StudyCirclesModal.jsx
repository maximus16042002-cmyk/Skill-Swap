import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import Input from '../common/Input';
import { EmptyState, Pill } from '../ui/primitives';

const STORE = 'skillswap_circles';
const SAMPLES = [
  {
    id: 'circle-1',
    title: 'Pandas practice',
    hostName: 'Ananya Sharma',
    hostCourse: 'BCA 3rd Year',
    skill: 'Python',
    venue: 'Central Library, Lab 2',
    dayTime: 'Tuesdays and Thursdays, 4:30 PM',
    maxSeats: 8,
    members: ['sample-1', 'sample-2', 'sample-3'],
    description: 'We clean up a real dataset together each week.',
  },
  {
    id: 'circle-2',
    title: 'Figma evenings',
    hostName: 'Pooja Hegde',
    hostCourse: 'BA Journalism',
    skill: 'Figma',
    venue: 'Media Studies common room',
    dayTime: 'Wednesdays, 3:30 PM',
    maxSeats: 6,
    members: ['sample-2', 'sample-4'],
    description: 'Bring a laptop. Everyone designs one screen, then we swap feedback.',
  },
  {
    id: 'circle-3',
    title: 'Speak up',
    hostName: 'Diya Menon',
    hostCourse: 'BA Journalism',
    skill: 'Public Speaking',
    venue: 'Quadrangle garden',
    dayTime: 'Fridays, 4:00 PM',
    maxSeats: 10,
    members: ['sample-5'],
    description: 'Two-minute talks on surprise topics, with kind feedback.',
  },
];
const SAMPLE_IDS = new Set(SAMPLES.map((c) => c.id));
const BLANK = { title: '', skill: '', venue: 'Central Library', dayTime: 'Thursdays at 4:30 PM', description: '' };

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    return Array.isArray(saved) ? saved : SAMPLES;
  } catch {
    return SAMPLES;
  }
};

const Circle = ({ circle: c, joined, onJoin, onDelete }) => {
  const full = c.members.length >= c.maxSeats;
  const sample = SAMPLE_IDS.has(c.id);
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 border-b border-line py-5">
      <div className="min-w-0 flex-1 basis-64 [overflow-wrap:anywhere]">
        <h3 className="flex flex-wrap items-center gap-x-2.5 text-xl font-bold leading-snug">{c.title} {sample && <Pill>Sample circle</Pill>}</h3>
        <p className="mt-0.5 text-base text-muted">{c.skill}, with {c.hostName}</p>
        {c.description && <p className="mt-2 text-base">{c.description}</p>}
        <p className="mt-2 text-base font-semibold leading-snug">{c.dayTime}<span className="block font-normal">{c.venue}</span></p>
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 sm:w-40 sm:flex-col sm:items-stretch sm:text-center">
        <Button variant={joined ? 'outline' : 'primary'} disabled={full && !joined} onClick={onJoin} aria-label={`${joined ? 'Leave' : 'Join'} ${c.title}`}>{joined ? 'Leave' : 'Join Circle'}</Button>
        <p className="text-base text-muted">{joined && 'You’re in. '}{full && !joined ? 'Full' : `${c.members.length} of ${c.maxSeats} places`}</p>
        {!sample && <Button variant="ghost" onClick={onDelete} aria-label={`Delete ${c.title}`}>Delete</Button>}
      </div>
    </li>
  );
};

const StudyCirclesModal = ({ isOpen, onClose }) => {
  const { currentUser, userProfile } = useAuth();
  const toast = useToast();
  const [circles, setCircles] = useState(load);
  const [draft, setDraft] = useState(null);
  const me = currentUser?.email || 'me';

  const save = (next, message) => {
    setCircles(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
      toast.success(message);
    } catch {
      toast.error('Couldn’t save that on this device');
    }
  };

  const toggle = (id) => save(
    circles.map((c) => (c.id !== id ? c : { ...c, members: c.members.includes(me) ? c.members.filter((m) => m !== me) : [...c.members, me] })),
    'Saved on this device',
  );

  const create = (e) => {
    e.preventDefault();
    const text = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()]));
    if (!text.title || !text.skill) return;
    save([{
      id: `circle-${Date.now()}`,
      ...text,
      hostName: userProfile?.fullName || 'you',
      hostCourse: userProfile?.course || '',
      maxSeats: 8,
      members: [me],
    }, ...circles], 'Circle saved on this device');
    setDraft(null);
  };

  const field = (key) => ({ id: `circle-${key}`, value: draft[key], onChange: (e) => setDraft({ ...draft, [key]: e.target.value }) });

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="lg"
      title="Study Circles"
      subtitle="Saved on this device only. Other students can’t see your circles."
      footer={draft ? (
        <>
          <Button variant="ghost" onClick={() => setDraft(null)}>View Circles</Button>
          <Button type="submit" form="new-circle">Save Circle</Button>
        </>
      ) : <Button onClick={() => setDraft(BLANK)}>Add a Circle</Button>}
    >
      {draft ? (
        <form id="new-circle" onSubmit={create} className="grid gap-5 sm:grid-cols-2">
          <Input label="What’s it called?" required maxLength={80} placeholder="Python on Thursdays" className="sm:col-span-2" {...field('title')} />
          <Input label="Skill" required maxLength={60} placeholder="Python" {...field('skill')} />
          <Input label="Where" required maxLength={100} {...field('venue')} />
          <Input label="When" required maxLength={100} className="sm:col-span-2" {...field('dayTime')} />
          <div className="sm:col-span-2">
            <label htmlFor="circle-description" className="field-label">What will you do together?</label>
            <textarea className="field resize-none" rows={3} maxLength={300} placeholder="Solve one problem set a week" {...field('description')} />
          </div>
        </form>
      ) : circles.length > 0 ? (
        <ul className="-mt-5">
          {circles.map((c) => (
            <Circle key={c.id} circle={c} joined={c.members.includes(me)} onJoin={() => toggle(c.id)} onDelete={() => save(circles.filter((x) => x.id !== c.id), 'Circle deleted')} />
          ))}
        </ul>
      ) : (
        <EmptyState compact title="No circles yet" description="Add one to keep its time and place handy." />
      )}
    </Modal>
  );
};

export default StudyCirclesModal;
