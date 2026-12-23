import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import MatchRow from '../swap/MatchRow';
import { calculateMatchScore } from '../../utils/matching';
import { firstName } from '../../utils/format';
import { EXAMPLE_STUDENTS, CAN_LEARN, CAN_TEACH } from './examples';

const Pick = ({ side, label, value, options, onChange }) => (
  <label className={`slip-half slip-${side} min-h-[84px] sm:min-h-[104px]`} data-fill="solid">
    <span className={`flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4 ${side === 'give' ? 'sm:justify-end sm:pr-4' : 'sm:pl-4'}`}>
      <span className="shrink-0 text-base sm:text-xl">{label}</span>
      <span className="relative inline-flex min-w-0 max-w-full items-center">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-11 w-full min-w-0 cursor-pointer appearance-none truncate rounded-none border-b-[3px] border-current bg-transparent py-0.5 pr-9 text-2xl font-bold leading-tight focus-visible:outline-current sm:text-[2rem]"
        >
          {options.map((o) => <option key={o} value={o} className="bg-paper text-lg font-medium text-ink">{o}</option>)}
        </select>
        <ChevronDown size={26} className="pointer-events-none absolute right-0" aria-hidden="true" />
      </span>
    </span>
  </label>
);

const verdict = (both, one, learn, teach) => {
  if (both.length === 1) return `${firstName(both[0].fullName)} fits both ways.`;
  if (both.length > 1) return `${both.length} people fit both ways.`;
  if (one.length === 1) return `${firstName(one[0].fullName)} teaches ${learn}, but isn’t looking for ${teach}.`;
  return `${one.length} people teach ${learn}, but nobody here is looking for ${teach}.`;
};

/** The app's own matching, on ten example students. */
const TryIt = () => {
  const [learn, setLearn] = useState('Figma');
  const [teach, setTeach] = useState('Python');

  const { both, one } = useMemo(() => {
    const me = { skillsToTeach: [teach], skillsToLearn: [learn] };
    const matched = EXAMPLE_STUDENTS
      .map((s) => ({ ...s, ...calculateMatchScore(me, s) }))
      .filter((s) => s.matchedTheyTeach.length > 0);
    return { both: matched.filter((s) => s.isTwoWay), one: matched.filter((s) => !s.isTwoWay) };
  }, [learn, teach]);

  return (
    <section id="try" className="border-y border-line bg-paper py-16 sm:py-24" aria-labelledby="try-title">
      <div className="wrap on-paper">
        <div className="max-w-[44rem]">
          <h2 id="try-title" className="text-[2.25rem] font-bold leading-[1.05] sm:text-[3.25rem]">See who you’d swap with.</h2>
          <p className="mt-4 text-lg text-muted sm:text-xl">Pick a skill for each arrow. The ten students here are examples. The matching is the real thing.</p>
        </div>

        <div className="slip mt-8 [--cut:30px] [--shift:5%] sm:mt-10 sm:[--cut:42px] sm:[--shift:12%]">
          <Pick side="get" label="I want to learn" value={learn} options={CAN_LEARN} onChange={setLearn} />
          <Pick side="give" label="I can teach" value={teach} options={CAN_TEACH} onChange={setTeach} />
        </div>

        <p className="mt-10 text-2xl font-bold leading-tight" aria-live="polite">{verdict(both, one, learn, teach)}</p>
        <div className="match-list mt-2">
          {[...both, ...one].map((s) => <MatchRow key={s.uid} student={s} />)}
        </div>
      </div>
    </section>
  );
};

export default TryIt;
