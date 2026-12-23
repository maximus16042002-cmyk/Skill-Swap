import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { PageHeader, ProgressBar } from '../components/ui/primitives';
import { getIcon } from '../components/ui/iconRegistry';
import Button from '../components/common/Button';
import { buttonClass } from '../components/common/buttonStyles';
import { LEVELS, XP_RULES } from '../utils/gamification';
import MentorshipCertificateModal from '../components/features/MentorshipCertificateModal';

/** Eight steps up, filled as far as you've climbed. */
const Steps = ({ xp, current }) => {
  const box = useRef(null);
  // On a phone the steps scroll sideways, so start at yours.
  useEffect(() => {
    const step = box.current?.querySelector('[aria-current]');
    if (step) box.current.scrollLeft = step.offsetLeft - box.current.offsetLeft - 120;
  }, [current.level]);
  return (
    <div ref={box} tabIndex={0} role="region" aria-label="Levels" className="no-scrollbar -mx-4 mt-8 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
      <ol className="grid min-w-[52rem] grid-cols-8 items-end gap-1">
        {LEVELS.map((l) => {
          const reached = xp >= l.min;
          const now = l.level === current.level;
          return (
            <li key={l.level} aria-current={now ? 'step' : undefined}>
              <div className="flex items-end overflow-hidden rounded-t-[5px] bg-line" style={{ height: 10 + l.level * 13 }}>
                {reached && <span className="h-full bg-ink" style={{ width: `${now ? Math.max(4, current.progress * 100) : 100}%` }} />}
              </div>
              <p className={`mt-2.5 text-base leading-tight ${now ? 'font-bold' : reached ? 'font-semibold' : 'text-muted'}`}>{l.name}</p>
              <p className="text-[15px] tabular-nums text-muted">{l.min} XP</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

const Badge = ({ badge }) => {
  const Icon = getIcon(badge.icon);
  return (
    <li className="flex gap-4 border-b border-line py-4">
      <Icon size={26} strokeWidth={1.8} className={`mt-0.5 shrink-0 ${badge.unlocked ? '' : 'text-edge'}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={`text-lg leading-snug ${badge.unlocked ? 'font-bold' : 'font-semibold text-muted'}`}>{badge.name}</p>
        <p className="text-base leading-snug text-muted">{badge.description}</p>
        {!badge.unlocked && badge.target > 1 && <ProgressBar value={badge.progress} className="mt-3 max-w-60" />}
      </div>
      <p className="shrink-0 text-right text-base leading-snug">
        {badge.unlocked
          ? <span className="inline-flex items-center gap-1.5 font-semibold"><Check size={18} strokeWidth={2.6} aria-hidden="true" /> Earned</span>
          : <span className="tabular-nums">{badge.target === 100 ? `${badge.value}%` : `${badge.value} of ${badge.target}`}</span>}
        <span className="block capitalize text-muted">{badge.tier}</span>
      </p>
    </li>
  );
};

const BadgeList = ({ title, badges }) => (
  <section>
    <h3 className="text-xl font-bold">{title}</h3>
    <ul className="mt-3 border-t border-line">
      {[...badges].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.progress - a.progress).map((b) => <Badge key={b.id} badge={b} />)}
    </ul>
  </section>
);

const AchievementsPage = () => {
  const { xp, levelInfo, achievements, me, sessions } = useAppData();
  const [certificateOpen, setCertificateOpen] = useState(false);
  const earned = achievements.filter((a) => a.unlocked).length;

  return (
    <div>
      <PageHeader
        title="Achievements"
        description="XP is worked out from your profile and your reviews. A review can only be written after a completed session."
        actions={(
          <>
            <Button variant="outline" size="lg" onClick={() => setCertificateOpen(true)}>View certificate</Button>
            <Link to="/leaderboard" className={buttonClass({ variant: 'ghost', size: 'lg' })}>See the leaderboard</Link>
          </>
        )}
      />

      <section aria-labelledby="level" className="border-t border-line pt-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <div>
            <h2 id="level" className="text-[1.75rem] font-bold leading-tight sm:text-4xl">Level {levelInfo.level}, {levelInfo.name}</h2>
            <p className="mt-1 text-lg text-muted">
              {levelInfo.next ? `${levelInfo.next.min - xp.total} XP to go until ${levelInfo.next.name}.` : 'That’s the highest level there is.'}
            </p>
          </div>
          <p className="text-5xl font-bold leading-none tabular-nums sm:text-6xl">{xp.total} <span className="text-2xl font-semibold">XP</span></p>
        </div>
        <Steps xp={xp.total} current={levelInfo} />
      </section>

      <section aria-labelledby="xp" className="mt-16">
        <h2 id="xp" className="text-2xl font-bold sm:text-3xl">Where your XP comes from</h2>
        <ul className="mt-5 border-t border-line">
          {XP_RULES.map((rule) => (
            <li key={rule.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 border-b border-line py-3.5 sm:grid-cols-[17rem_minmax(0,1fr)_auto]">
              <span className="text-lg font-semibold leading-snug">{rule.label}</span>
              <span className="row-start-2 text-base text-muted sm:row-start-auto">{rule.detail}</span>
              <span className="text-xl font-bold tabular-nums">{xp.breakdown.find((b) => b.id === rule.id)?.xp || 0}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="badges" className="mt-16">
        <h2 id="badges" className="text-2xl font-bold sm:text-3xl">Badges</h2>
        <p className="mt-1 text-lg text-muted">You have {earned} of {achievements.length}.</p>
        <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-2">
          <BadgeList title="On your public profile" badges={achievements.filter((a) => a.scope === 'public')} />
          <BadgeList title="Only you can see these" badges={achievements.filter((a) => a.scope !== 'public')} />
        </div>
      </section>

      <MentorshipCertificateModal
        isOpen={certificateOpen}
        onClose={() => setCertificateOpen(false)}
        studentProfile={me}
        levelInfo={levelInfo}
        xp={xp}
        completedSessionsCount={(sessions || []).filter((s) => s.status === 'completed').length}
      />
    </div>
  );
};

export default AchievementsPage;
