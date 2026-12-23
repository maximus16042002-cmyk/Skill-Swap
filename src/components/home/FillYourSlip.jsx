import React from 'react';
import SkillInput from '../ui/SkillInput';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { addLearningSkill, addTeachingSkill } from '../../services/firestoreService';
import { joinWords } from '../../utils/format';

const SIDES = {
  get: { id: 'home-learn', key: 'skillsToLearn', save: addLearningSkill, ask: 'I want to learn', done: 'You want to learn', hint: 'Figma, guitar, Excel' },
  give: { id: 'home-teach', key: 'skillsToTeach', save: addTeachingSkill, ask: 'I can teach', done: 'You can teach', hint: 'Python, sketching, Hindi' },
};

/** One arrow: a box to type in until there is a skill on it. */
const Side = ({ side, next }) => {
  const { me, uid } = useAppData();
  const { updateLocalProfile } = useAuth();
  const toast = useToast();
  const { id, key, save, ask, done, hint } = SIDES[side];
  const skills = me?.[key] || [];

  const add = async (skill) => {
    try {
      const clean = await save(uid, skill);
      updateLocalProfile({ [key]: [...skills, clean || skill] });
      // On to the other arrow, or to the people it found.
      setTimeout(() => (document.getElementById(next) || document.getElementById('people'))?.focus(), 80);
      return true;
    } catch (err) {
      toast.error('Couldn’t add that skill', { description: err.message });
      return false;
    }
  };

  return (
    <div className={`slip-half slip-${side} min-h-[112px]`} data-fill={skills.length ? 'solid' : 'open'}>
      {skills.length ? (
        <p className="leading-tight">{done} <span className="ml-1.5 text-2xl font-bold">{joinWords(skills, 3)}</span></p>
      ) : (
        <div className="w-full max-w-lg py-1">
          <label htmlFor={id} className="mb-1.5 block text-lg font-bold">{ask}</label>
          <SkillInput id={id} existing={skills} onAdd={add} placeholder={hint} />
        </div>
      )}
    </div>
  );
};

/** The first thing a new student sees: an empty slip with a box on each arrow. */
const FillYourSlip = () => (
  <section aria-labelledby="fill-slip">
    <h2 id="fill-slip" className="text-2xl font-bold sm:text-3xl">Start with one skill on each side</h2>
    <p className="mt-1.5 max-w-xl text-lg text-muted">Then you’ll see who fits both ways.</p>
    <div className="slip mt-5">
      <Side side="get" next="home-teach" />
      <Side side="give" next="home-learn" />
    </div>
  </section>
);

export default FillYourSlip;
