import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, MessageCircle, CalendarDays, Trophy, Check, CheckCheck, MapPin, Clock, Star, ArrowRight, Send, Flame, BadgeCheck, GraduationCap } from 'lucide-react';
import Avatar from '../ui/Avatar';
import { ProgressRing, SkillChip } from '../ui/primitives';
import { ALL_CATALOG_SKILLS } from '../../utils/skillCatalog';

const TABS = [
  {
    id: 'match',
    icon: Sparkles,
    title: 'Smart matching',
    copy: 'Two-way match scores, shared availability and reputation rank the classmates who fit you best — with the reasons spelled out.',
  },
  {
    id: 'chat',
    icon: MessageCircle,
    title: 'Real-time chat',
    copy: 'Accepting a swap opens a private chat instantly. Read receipts, quick replies and live unread badges keep things moving.',
  },
  {
    id: 'sessions',
    icon: CalendarDays,
    title: 'Session scheduling',
    copy: 'Propose a time and campus venue, confirm in one tap, add it to Google Calendar or Outlook, then mark it done.',
  },
  {
    id: 'grow',
    icon: Trophy,
    title: 'Reviews & XP',
    copy: 'Partners rate each completed session. Earn XP, level up from Freshman to Campus Legend and unlock badges.',
  },
];

const Frame = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 16, scale: 0.98 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -12, scale: 0.98 }}
    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    className="absolute inset-0 flex flex-col gap-3 p-5 sm:p-6"
  >
    {children}
  </motion.div>
);

const MatchMock = () => (
  <Frame>
    {[
      { name: 'Pooja Hegde', uid: 'p', avatar: 'aurora', score: 100, skill: 'Figma', reason: 'Teaches Figma — on your wishlist' },
      { name: 'Meera Varma', uid: 'm', avatar: 'ember', score: 100, skill: 'Public Speaking', reason: 'Wants Web Development — which you teach' },
      { name: 'Diya Krishnan', uid: 'd', avatar: 'lagoon', score: 50, skill: 'Statistics', reason: 'Both free on Wednesday' },
    ].map((s, i) => (
      <motion.div key={s.uid} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-white/10 dark:bg-slate-900">
        <Avatar name={s.name} uid={s.uid} avatarId={s.avatar} size="md" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-slate-900 dark:text-white">{s.name}</p>
          <p className="flex items-center gap-1 truncate text-xs text-slate-600 dark:text-slate-400"><Sparkles size={11} className="shrink-0 text-amber-500" /> {s.reason}</p>
        </div>
        <ProgressRing value={s.score / 100} size={44} stroke={4} tone={s.score === 100 ? 'emerald' : 'brand'}>
          <span className="text-[11px] font-black text-slate-900 dark:text-white">{s.score}%</span>
        </ProgressRing>
      </motion.div>
    ))}
  </Frame>
);

const ChatMock = () => (
  <Frame>
    <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3 dark:border-white/10">
      <Avatar name="Pooja Hegde" uid="p" avatarId="aurora" size="sm" online />
      <div>
        <p className="text-sm font-black text-slate-900 dark:text-white">Pooja Hegde</p>
        <p className="text-[11px] text-emerald-500">Active now</p>
      </div>
    </div>
    <div className="flex flex-1 flex-col justify-end gap-2">
      {[
        { mine: false, text: 'Yay, accepted! When do you want to start? 😄' },
        { mine: true, text: 'Library reading hall, Thursday 4:30? Python basics first.' },
        { mine: false, text: 'Perfect. I\'ll bring my laptop 💻' },
      ].map((m, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.35 }} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
          <span className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${m.mine ? 'rounded-br-sm bg-gradient-to-br from-brand-600 to-violet-600 text-white' : 'rounded-bl-sm bg-white text-slate-800 dark:bg-white/10 dark:text-slate-100'}`}>{m.text}</span>
        </motion.div>
      ))}
      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} className="flex items-center justify-end gap-1 text-[10px] font-bold text-brand-500"><CheckCheck size={12} /> Seen</motion.span>
    </div>
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-slate-900">
      <span className="flex-1 text-xs text-slate-400">Message Pooja…</span>
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white"><Send size={13} /></span>
    </div>
  </Frame>
);

const SessionsMock = () => (
  <Frame>
    {[
      { skill: 'UI/UX Design', who: 'Pooja Hegde', day: '15', dow: 'Thu', time: '4:30 PM · 1h 30m', venue: 'MCC Central Library', status: 'Confirmed', tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', bar: 'from-emerald-400 to-teal-500' },
      { skill: 'Public Speaking', who: 'Rhea Fernandes', day: '14', dow: 'Wed', time: '5:00 PM · 1h', venue: 'Seminar Hall 2', status: 'Awaiting you', tone: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', bar: 'from-amber-400 to-orange-500' },
    ].map((s, i) => (
      <motion.div key={s.skill} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.12 }} className="relative flex gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900">
        <div className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${s.bar}`} />
        <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 py-1.5 dark:border-white/10">
          <span className="text-[9px] font-black uppercase text-carmel-500">Oct</span>
          <span className="text-xl font-black leading-none text-slate-900 dark:text-white">{s.day}</span>
          <span className="text-[9px] font-bold text-slate-500">{s.dow}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-black text-slate-900 dark:text-white">{s.skill}</p>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${s.tone}`}>{s.status}</span>
          </div>
          <p className="text-xs text-slate-500">with {s.who}</p>
          <div className="mt-1.5 flex flex-wrap gap-x-3 text-[11px] font-semibold text-slate-500">
            <span className="flex items-center gap-1"><Clock size={11} /> {s.time}</span>
            <span className="flex items-center gap-1"><MapPin size={11} /> {s.venue}</span>
          </div>
          {i === 1 && (
            <div className="mt-2 flex gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white"><Check size={11} /> Confirm</span>
              <span className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-500 dark:border-white/10">Decline</span>
            </div>
          )}
        </div>
      </motion.div>
    ))}
  </Frame>
);

const GrowMock = () => (
  <Frame>
    <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-slate-900 via-brand-950 to-violet-950 p-4 text-white">
      <ProgressRing value={0.66} size={72} stroke={7} tone="gold">
        <span className="text-center leading-none"><span className="block text-[8px] font-black uppercase text-amber-200">Level</span><span className="text-xl font-black">4</span></span>
      </ProgressRing>
      <div>
        <p className="text-base font-black">Mentor</p>
        <p className="text-xs font-bold text-amber-200">555 XP · 295 to Guide</p>
      </div>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-center gap-2">
        <Avatar name="Ananya Sharma" uid="a" avatarId="carmel" size="xs" />
        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Ananya Sharma</span>
        <span className="ml-auto flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={12} className="fill-amber-400 text-amber-400" />)}</span>
      </div>
      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">“Her Figma practice file is gold. Auto-layout makes sense now.”</p>
    </div>
    <div className="grid grid-cols-3 gap-2">
      {[{ icon: BadgeCheck, label: 'Profile Pro', c: 'from-slate-200 to-slate-400' }, { icon: Flame, label: 'Dedicated', c: 'from-slate-200 to-slate-400' }, { icon: Star, label: 'Top Rated', c: 'from-yellow-300 to-amber-500' }].map((b, i) => (
        <motion.div key={b.label} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + i * 0.12, type: 'spring' }} className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2.5 dark:border-white/10 dark:bg-slate-900">
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-slate-900 ${b.c}`}><b.icon size={16} /></span>
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">{b.label}</span>
        </motion.div>
      ))}
    </div>
  </Frame>
);

const MOCKS = { match: MatchMock, chat: ChatMock, sessions: SessionsMock, grow: GrowMock };

export const SkillMarquee = () => {
  const skills = ALL_CATALOG_SKILLS.slice(0, 28);
  const row = [...skills, ...skills];
  return (
    <div className="mask-fade-x relative overflow-hidden border-y border-slate-200/70 bg-white/60 py-4 dark:border-white/[0.06] dark:bg-white/[0.02]" aria-label="Skills students swap on campus">
      <div className="flex w-max animate-marquee gap-2 hover:[animation-play-state:paused]">
        {row.map((s, i) => <SkillChip key={`${s}-${i}`} skill={s} />)}
      </div>
    </div>
  );
};

const PlatformTour = () => {
  const [active, setActive] = useState('match');
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => {
      setActive((a) => TABS[(TABS.findIndex((x) => x.id === a) + 1) % TABS.length].id);
    }, 5000);
    return () => clearInterval(t);
  }, [paused]);

  const Mock = MOCKS[active];

  return (
    <section className="relative overflow-hidden py-20 sm:py-28" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <GraduationCap size={14} /> The complete exchange, in one app
          </span>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            From first match to <span className="text-brand-600 dark:text-brand-400">five-star session</span>
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">Everything happens live — no WhatsApp groups, no lost messages, no forgotten meetups.</p>
        </div>

        <div className="mt-12 grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <div className="space-y-2.5" role="tablist" aria-label="Platform features">
              {TABS.map((t) => {
                const on = t.id === active;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(t.id)}
                    className={`relative w-full overflow-hidden rounded-2xl border p-5 text-left transition ${on ? 'border-brand-300 bg-white shadow-lift dark:border-brand-400/30 dark:bg-slate-900' : 'border-transparent hover:bg-white/60 dark:hover:bg-white/[0.03]'}`}
                  >
                    <div className="flex items-start gap-4">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition ${on ? 'bg-gradient-to-br from-brand-600 via-violet-600 to-carmel-600 text-white shadow-glow-brand' : 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400'}`}>
                        <t.icon size={20} />
                      </span>
                      <div>
                        <p className={`text-base font-black ${on ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>{t.title}</p>
                        <AnimatePresence initial={false}>
                          {on && (
                            <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                              <span className="block pt-1">{t.copy}</span>
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                    {on && !paused && (
                      <motion.span key={`${t.id}-bar`} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-brand-500 to-carmel-500" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 5, ease: 'linear' }} />
                    )}
                  </button>
                );
              })}
            </div>
            <Link to="/register" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:bg-brand-600 dark:bg-white dark:text-slate-900 dark:hover:bg-brand-300">
              Try it with your MCC email <ArrowRight size={16} />
            </Link>
          </div>

          <div className="relative">
            <div className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-brand-500/25 via-violet-500/20 to-carmel-500/25 blur-2xl" />
            <div className="relative h-[26rem] overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-50 shadow-2xl dark:border-white/10 dark:bg-slate-950">
              <div className="flex items-center gap-1.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-slate-900">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-3 flex-1 truncate rounded-md bg-slate-100 px-3 py-1 text-[11px] text-slate-400 dark:bg-white/5">skillswap.mcc / {active}</span>
              </div>
              <div className="relative h-[calc(100%-2.75rem)]">
                <AnimatePresence mode="wait"><Mock key={active} /></AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatformTour;
