import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppData } from '../../context/AppDataContext';
import Avatar from '../ui/Avatar';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import { SwapArrow } from '../swap/SwapSlip';
import { Choice } from '../ui/primitives';
import { planFor } from '../../utils/studyPlans';
import { firstName, joinWords, shortCourse } from '../../utils/format';

const TRY = ['Python', 'React.js', 'Figma', 'Public Speaking', 'Guitar'];

const StudyPlannerModal = ({ isOpen, onClose }) => {
  const { peers } = useAppData();
  const [topic, setTopic] = useState('');
  const [plan, setPlan] = useState(null);

  const teachers = plan
    ? peers.map((p) => ({ ...p, matching: (p.skillsToTeach || []).filter(plan.teaches) })).filter((p) => p.matching.length > 0)
    : [];

  return (
    <Modal open={isOpen} onClose={onClose} size="lg" title="Study Planner" subtitle="Pick a skill to get a week-by-week plan and see who teaches it.">
      <form onSubmit={(e) => { e.preventDefault(); if (topic.trim()) setPlan(planFor(topic)); }}>
        <label htmlFor="plan-topic" className="field-label">What do you want to learn?</label>
        <div className="flex gap-2">
          <input id="plan-topic" className="field" value={topic} maxLength={60} autoComplete="off" onChange={(e) => setTopic(e.target.value)} placeholder="React.js, Python, French" />
          <Button type="submit" disabled={!topic.trim()}>Make a plan</Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {TRY.map((name) => <Choice key={name} on={plan?.topic === name} onClick={() => { setTopic(name); setPlan(planFor(name)); }}>{name}</Choice>)}
        </div>
      </form>

      {plan && (
        <div className="mt-9 space-y-10" aria-live="polite">
          <section>
            <h3 className="text-2xl font-bold leading-tight [overflow-wrap:anywhere]">{plan.title}</h3>
            <p className="mt-1 text-base text-muted">{plan.weeks.length} weeks, 2 sessions a week</p>
            <ol className="mt-4 border-t border-line">
              {plan.weeks.map(([name, detail], i) => (
                <li key={name} className="border-b border-line py-3.5 sm:grid sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                  <p className="text-base text-muted sm:text-lg">Week {i + 1}</p>
                  <div>
                    <p className="text-lg font-bold leading-snug">{name}</p>
                    <p className="text-base">{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h3 className="text-2xl font-bold leading-tight">Students who teach this ({teachers.length})</h3>
            {teachers.length > 0 ? (
              <ul className="mt-4 border-t border-line">
                {teachers.slice(0, 4).map((s) => (
                  <li key={s.uid} className="grid items-center gap-x-5 gap-y-3 border-b border-line py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size="md" />
                      <p className="min-w-0 leading-snug">
                        <Link to={`/student/${s.uid}`} onClick={onClose} className="-my-2.5 inline-block py-2.5 text-lg font-bold [overflow-wrap:anywhere] hover:underline hover:decoration-2 hover:underline-offset-4">{s.fullName}</Link>
                        <span className="block text-base text-muted">{s.isDemo && 'Sample profile, '}{shortCourse(s.course)}</span>
                      </p>
                    </div>
                    <SwapArrow side="get" who={`${firstName(s.fullName)} teaches`} what={joinWords(s.matching, 2)} fill="soft" size="sm" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-base text-muted">Nobody lists this skill yet. Try a shorter word, or look through Discover.</p>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
};

export default StudyPlannerModal;
