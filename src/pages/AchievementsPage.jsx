import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, Zap, Lock, CheckCircle2, Globe2, EyeOff, ChevronRight } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { PageHeader, ProgressRing, ProgressBar, Section, Pill } from '../components/ui/primitives';
import { getIcon } from '../components/ui/iconRegistry';
import { LEVELS, XP_RULES, TIER_STYLES } from '../utils/gamification';
import MentorshipCertificateModal from '../components/features/MentorshipCertificateModal';

const AchievementsPage = () => {
  const { xp, levelInfo, achievements, me, sessions } = useAppData();
  const [certOpen, setCertOpen] = useState(false);
  const completedCount = (sessions || []).filter((s) => s.status === 'completed').length;
  const unlocked = achievements.filter((a) => a.unlocked);
  const sorted = [...achievements].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.progress - a.progress);
  const maxBreakdown = Math.max(1, ...xp.breakdown.map((b) => b.xp));

  return (
    <div>
      <PageHeader eyebrow="Your progress" title="Achievements" icon={Award} description="Earn XP by sharing skills and completing reviewed sessions. Unlock badges as you grow." />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Level card */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 p-6 text-white shadow-lift dark:border-white/10 dark:bg-gradient-to-br dark:from-slate-900 dark:to-brand-950 lg:col-span-2">
          <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-amber-400/10 blur-2xl" />
          <div className="relative flex flex-col items-center gap-6 sm:flex-row">
            <ProgressRing value={levelInfo.progress} size={140} stroke={10} tone="gold">
              <span className="text-center leading-none">
                <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">Level</span>
                <span className="block text-5xl font-black">{levelInfo.level}</span>
              </span>
            </ProgressRing>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-200">{me?.fullName}</p>
              <h2 className="mt-1 text-3xl font-black">{levelInfo.name}</h2>
              <p className="mt-1 text-lg font-bold tabular-nums text-white/90">{xp.total} XP</p>
              {levelInfo.next ? (
                <>
                  <ProgressBar value={levelInfo.progress} tone="gold" className="mt-4 bg-white/10" />
                  <p className="mt-2 text-sm text-white/70">{levelInfo.next.min - xp.total} XP until <strong className="text-white">{levelInfo.next.name}</strong></p>
                </>
              ) : (
                <p className="mt-3 text-sm text-amber-200">You've reached the highest level. Legendary.</p>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Pill tone="gold">{unlocked.length}/{achievements.length} badges</Pill>
                <button
                  type="button"
                  onClick={() => setCertOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1 text-[11px] font-black text-slate-950 shadow hover:from-amber-300 hover:to-amber-400 transition"
                >
                  <Award size={13} /> View Official Certificate
                </button>
                <Link to="/leaderboard" className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold hover:bg-white/20">See leaderboard <ChevronRight size={12} /></Link>
              </div>
            </div>
          </div>

          {/* Level ladder */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Level progression milestones"
            className="relative mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4 rounded-2xl focus:outline-hidden focus:ring-1 focus:ring-amber-400/50"
          >
            {LEVELS.map((l) => {
              const reached = xp.total >= l.min;
              const current = l.level === levelInfo.level;
              return (
                <div key={l.level} className={`rounded-2xl border p-2.5 ${current ? 'border-amber-300/60 bg-amber-400/15' : reached ? 'border-white/15 bg-white/10' : 'border-white/5 bg-white/[0.03] opacity-60'}`}>
                  <p className="text-[10px] font-black uppercase tracking-wider text-amber-200">Lv {l.level}</p>
                  <p className="truncate text-xs font-bold">{l.name}</p>
                  <p className="text-[10px] tabular-nums text-white/60">{l.min} XP</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* XP breakdown */}
        <Section title="Where your XP comes from" icon={Zap}>
          <ul className="space-y-3.5">
            {xp.breakdown.map((b) => (
              <li key={b.id}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">{b.label}</span>
                  <span className="font-black tabular-nums text-amber-600 dark:text-amber-300">+{b.xp}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${(b.xp / maxBreakdown) * 100}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-500" />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">How to earn XP</p>
            <ul className="space-y-1.5">
              {XP_RULES.map((r) => (
                <li key={r.id} className="text-xs text-slate-600 dark:text-slate-300"><strong className="text-slate-800 dark:text-slate-100">{r.label}:</strong> {r.detail}</li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-400">XP is recalculated from verified data — reviews only exist after completed sessions — so it can't be faked.</p>
          </div>
        </Section>
      </div>

      {/* Badges */}
      <h2 className="mb-4 mt-10 flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white"><Award size={20} className="text-amber-500" /> Badges</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sorted.map((a, i) => {
          const Icon = getIcon(a.icon, Award);
          const tier = TIER_STYLES[a.tier];
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              whileHover={{ y: -3 }}
              className={`surface relative overflow-hidden p-5 ${a.unlocked ? '' : 'bg-slate-50 dark:bg-white/[0.02]'}`}
            >
              {a.unlocked && <div className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-30 blur-2xl ${tier.ring}`} />}
              <div className="relative flex items-start gap-4">
                <span className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${a.unlocked ? `bg-gradient-to-br ${tier.ring} text-slate-900 shadow-lg` : 'bg-slate-200 text-slate-400 dark:bg-white/[0.06] dark:text-slate-500'}`}>
                  {a.unlocked ? <Icon size={24} /> : <Lock size={20} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-black text-slate-900 dark:text-white">{a.name}</p>
                    <span className={`text-[10px] font-black uppercase tracking-wider ${tier.text}`}>{tier.label}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{a.description}</p>
                  <div className="mt-3 flex items-center gap-2">
                    {a.unlocked ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400"><CheckCircle2 size={14} /> Unlocked</span>
                    ) : (
                      <>
                        <ProgressBar value={a.progress} className="flex-1" tone="gold" />
                        <span className="text-[11px] font-bold tabular-nums text-slate-400">{a.value}/{a.target}</span>
                      </>
                    )}
                    <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-slate-400" title={a.scope === 'public' ? 'Shown on your public profile' : 'Only visible to you'}>
                      {a.scope === 'public' ? <Globe2 size={11} /> : <EyeOff size={11} />} {a.scope === 'public' ? 'Public' : 'Private'}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <MentorshipCertificateModal
        isOpen={certOpen}
        onClose={() => setCertOpen(false)}
        studentProfile={me}
        levelInfo={levelInfo}
        xp={xp}
        completedSessionsCount={completedCount}
      />
    </div>
  );
};

export default AchievementsPage;
