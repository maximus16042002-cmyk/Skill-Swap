import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  UserRound, Layers, CalendarDays, Settings2, Save, Globe, Check, Eye,
  Sun, Moon, LogOut, KeyRound, Bell, Sparkles, GraduationCap, Heart, Palette, Mail,
} from 'lucide-react';
import { Github, Linkedin, Instagram } from '../components/ui/BrandIcons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/common/Button';
import SkillInput from '../components/ui/SkillInput';
import { PageHeader, Tabs, Section, SkillChip, ProgressRing, Switch, Pill } from '../components/ui/primitives';
import {
  updateUserProfile,
  addTeachingSkill,
  removeTeachingSkill,
  addLearningSkill,
  removeLearningSkill,
  addInterest,
  removeInterest,
} from '../services/firestoreService';
import { AVATAR_PRESETS, avatarGradient, getAvatarPreset } from '../utils/avatars';
import { PROFICIENCY_LEVELS, skillLevelKey, getSkillLevel } from '../utils/skillCatalog';
import { calculateProfileCompletion, getProfileChecklist, WEEK_DAYS, ACADEMIC_YEARS } from '../utils/profile';
import { CAMPUS_VENUES } from '../utils/sessions';
import { MCC_COURSES } from '../utils/constants';
import { shortCourse } from '../utils/format';

const LINK_FIELDS = [
  { id: 'github', label: 'GitHub', icon: Github, placeholder: 'https://github.com/username' },
  { id: 'linkedin', label: 'LinkedIn', icon: Linkedin, placeholder: 'https://linkedin.com/in/username' },
  { id: 'portfolio', label: 'Portfolio', icon: Globe, placeholder: 'https://your-site.com' },
  { id: 'instagram', label: 'Instagram', icon: Instagram, placeholder: 'https://instagram.com/username' },
];

const SkillList = ({ title, icon, description, skills, onAdd, onRemove, profile, withLevels, onLevel, extra, suggestions = true, placeholder }) => (
  <Section title={title} icon={icon} subtitle={description}>
    <SkillInput onAdd={onAdd} existing={skills} extraSuggestions={extra} suggestions={suggestions} placeholder={placeholder} disabled={skills.length >= 30} />
    <div className="mt-4 space-y-2">
      {skills.length === 0 && <p className="text-sm text-slate-500">Nothing here yet — add your first one above.</p>}
      {withLevels ? (
        skills.map((s) => {
          const level = getSkillLevel(profile, s);
          return (
            <motion.div key={s} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2 rounded-2xl border border-slate-200 p-2.5 sm:flex-row sm:items-center dark:border-white/[0.07]">
              <SkillChip skill={s} level={level} onRemove={() => onRemove(s)} className="self-start sm:self-auto" />
              <div className="flex gap-1 sm:ml-auto" role="radiogroup" aria-label={`${s} proficiency`}>
                {PROFICIENCY_LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={level?.id === l.id}
                    onClick={() => onLevel(s, level?.id === l.id ? null : l.id)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${level?.id === l.id ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10'}`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </motion.div>
          );
        })
      ) : (
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => <SkillChip key={s} skill={s} onRemove={() => onRemove(s)} />)}
        </div>
      )}
    </div>
    <p className="mt-3 text-right text-[11px] font-semibold text-slate-400">{skills.length}/30</p>
  </Section>
);

const ProfilePage = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser, userProfile, updateLocalProfile, logout, resetPassword } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { peers, levelInfo, xp } = useAppData();
  const uid = currentUser?.uid;
  const tab = params.get('tab') || 'profile';

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  // Initialise the editable copy once the profile arrives (not on every live update).
  useEffect(() => {
    if (userProfile && !form) {
      setForm({
        fullName: userProfile.fullName || '',
        headline: userProfile.headline || '',
        course: userProfile.course || MCC_COURSES[0],
        year: userProfile.year || ACADEMIC_YEARS[2],
        bio: userProfile.bio || '',
        avatar: userProfile.avatar || '',
        links: { github: '', linkedin: '', portfolio: '', instagram: '', ...(userProfile.links || {}) },
        days: userProfile.availability?.days || [],
        preferredTime: userProfile.availability?.preferredTime || '',
        venue: userProfile.availability?.venue || '',
      });
    }
  }, [userProfile, form]);

  const campusSkills = useMemo(() => Array.from(new Set(peers.flatMap((p) => [...(p.skillsToTeach || []), ...(p.skillsToLearn || [])]))), [peers]);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const preview = useMemo(() => (form ? {
    ...userProfile,
    ...form,
    availability: { days: form.days, preferredTime: form.preferredTime, venue: form.venue },
  } : userProfile), [form, userProfile]);
  const completion = calculateProfileCompletion(preview);
  const checklist = getProfileChecklist(preview);

  const dirty = useMemo(() => {
    if (!form || !userProfile) return false;
    const a = userProfile.availability || {};
    return form.fullName !== (userProfile.fullName || '') ||
      form.headline !== (userProfile.headline || '') ||
      form.course !== (userProfile.course || '') ||
      form.year !== (userProfile.year || '') ||
      form.bio !== (userProfile.bio || '') ||
      form.avatar !== (userProfile.avatar || '') ||
      JSON.stringify(form.links) !== JSON.stringify({ github: '', linkedin: '', portfolio: '', instagram: '', ...(userProfile.links || {}) }) ||
      JSON.stringify(form.days) !== JSON.stringify(a.days || []) ||
      form.preferredTime !== (a.preferredTime || '') ||
      form.venue !== (a.venue || '');
  }, [form, userProfile]);

  const save = async () => {
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      toast.error('Please enter your full name');
      return;
    }
    const badLink = Object.entries(form.links).find(([, v]) => v && !/^https?:\/\//i.test(v.trim()));
    if (badLink) {
      toast.error(`${LINK_FIELDS.find((l) => l.id === badLink[0]).label} link must start with https://`);
      return;
    }
    const payload = {
      fullName: form.fullName.trim().slice(0, 100),
      headline: form.headline.trim().slice(0, 120),
      course: form.course,
      year: form.year,
      bio: form.bio.trim().slice(0, 1000),
      avatar: form.avatar,
      links: Object.fromEntries(Object.entries(form.links).map(([k, v]) => [k, v.trim().slice(0, 200)])),
      availability: { days: form.days, preferredTime: form.preferredTime.trim().slice(0, 200), venue: form.venue.slice(0, 100) },
    };
    setSaving(true);
    updateLocalProfile(payload);
    try {
      await updateUserProfile(uid, payload);
      toast.success('Profile saved', { description: 'Classmates now see your latest details.' });
    } catch (err) {
      toast.error('Could not save profile', { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const discard = () => setForm(null);

  // Skill list mutations persist immediately (atomic arrayUnion / arrayRemove).
  const mutate = (fn, key, makeNext) => async (skill) => {
    try {
      const clean = await fn(uid, skill);
      updateLocalProfile({ [key]: makeNext(userProfile?.[key] || [], clean || skill) });
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };
  const add = (list, item) => [...list, item];
  const remove = (list, item) => list.filter((s) => s !== item);

  const setLevel = async (skill, levelId) => {
    const next = { ...(userProfile?.skillLevels || {}) };
    if (levelId) next[skillLevelKey(skill)] = levelId;
    else delete next[skillLevelKey(skill)];
    updateLocalProfile({ skillLevels: next });
    try {
      await updateUserProfile(uid, { skillLevels: next });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const sendReset = async () => {
    try {
      await resetPassword(currentUser.email);
      toast.success('Password reset email sent', { description: currentUser.email });
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (!form) return null;

  const saveBar = (
    <div className="flex items-center justify-end gap-2">
      {dirty && <span className="mr-auto text-xs font-semibold text-amber-600 dark:text-amber-400">Unsaved changes</span>}
      {dirty && <Button variant="ghost" onClick={discard}>Discard</Button>}
      <Button onClick={save} loading={saving} disabled={!dirty}><Save size={16} /> Save changes</Button>
    </div>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Your profile"
        title="Profile & settings"
        icon={UserRound}
        description="A complete profile with skills, levels and availability gets you better matches."
        actions={<Link to={`/student/${uid}`} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-white dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"><Eye size={16} /> View public profile</Link>}
      />

      <Tabs
        layoutId="profile-edit-tabs"
        className="mb-6"
        value={tab}
        onChange={(t) => setParams(t === 'profile' ? {} : { tab: t }, { replace: true })}
        tabs={[
          { id: 'profile', label: 'Profile', icon: UserRound },
          { id: 'skills', label: 'Skills', icon: Layers },
          { id: 'availability', label: 'Availability', icon: CalendarDays },
          { id: 'preferences', label: 'Preferences', icon: Settings2 },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {tab === 'profile' && (
            <>
              <Section title="Avatar aura" icon={Palette} subtitle="Pick a gradient — no photo upload needed">
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
                  {AVATAR_PRESETS.map((p) => {
                    const active = (form.avatar || '') === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => set('avatar', p.id)}
                        title={p.name}
                        aria-label={`${p.name} avatar`}
                        aria-pressed={active}
                        className={`relative aspect-square rounded-2xl transition hover:scale-105 ${active ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900' : ''}`}
                        style={{ backgroundImage: avatarGradient(p) }}
                      >
                        {active && <Check size={16} className="absolute inset-0 m-auto text-white drop-shadow" />}
                      </button>
                    );
                  })}
                </div>
              </Section>

              <Section title="Basics" icon={GraduationCap}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="field-label">Full name</span>
                    <input className="field" value={form.fullName} maxLength={100} onChange={(e) => set('fullName', e.target.value)} />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="field-label">Headline</span>
                    <input className="field" value={form.headline} maxLength={120} placeholder="e.g. React mentor · design learner" onChange={(e) => set('headline', e.target.value)} />
                  </label>
                  <label className="block">
                    <span className="field-label">Course</span>
                    <select className="field" value={form.course} onChange={(e) => set('course', e.target.value)}>
                      {!MCC_COURSES.includes(form.course) && <option value={form.course}>{form.course}</option>}
                      {MCC_COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="field-label">Year</span>
                    <select className="field" value={form.year} onChange={(e) => set('year', e.target.value)}>
                      {!ACADEMIC_YEARS.includes(form.year) && <option value={form.year}>{form.year}</option>}
                      {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="flex items-center justify-between">
                      <span className="field-label">Bio</span>
                      <span className={`text-[11px] font-semibold tabular-nums ${form.bio.length < 10 ? 'text-amber-500' : 'text-slate-400'}`}>{form.bio.length}/1000</span>
                    </span>
                    <textarea className="field resize-none" rows={5} maxLength={1000} value={form.bio} placeholder="What do you love teaching? What are you curious about?" onChange={(e) => set('bio', e.target.value)} />
                  </label>
                </div>
              </Section>

              <Section title="Links" icon={Globe} subtitle="Optional — shown as icons on your public profile">
                <div className="grid gap-3 sm:grid-cols-2">
                  {LINK_FIELDS.map((l) => (
                    <label key={l.id} className="relative block">
                      <span className="sr-only">{l.label}</span>
                      <l.icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input className="field pl-10" value={form.links[l.id]} maxLength={200} placeholder={l.placeholder} onChange={(e) => set('links', { ...form.links, [l.id]: e.target.value })} />
                    </label>
                  ))}
                </div>
              </Section>
              {saveBar}
            </>
          )}

          {tab === 'skills' && (
            <>
              <SkillList
                title="Skills I can teach"
                icon={GraduationCap}
                description="Set a proficiency level so learners know what to expect"
                skills={userProfile?.skillsToTeach || []}
                profile={userProfile}
                withLevels
                onLevel={setLevel}
                extra={campusSkills}
                placeholder="e.g. Python, Figma, French…"
                onAdd={mutate(addTeachingSkill, 'skillsToTeach', add)}
                onRemove={mutate(removeTeachingSkill, 'skillsToTeach', remove)}
              />
              <SkillList
                title="Skills I want to learn"
                icon={Sparkles}
                description="We use these to find classmates who can teach you"
                skills={userProfile?.skillsToLearn || []}
                profile={userProfile}
                extra={campusSkills}
                placeholder="What do you want to learn next?"
                onAdd={mutate(addLearningSkill, 'skillsToLearn', add)}
                onRemove={mutate(removeLearningSkill, 'skillsToLearn', remove)}
              />
              <SkillList
                title="Interests"
                icon={Heart}
                description="Hobbies and topics — shared interests boost your smart ranking"
                skills={userProfile?.interests || []}
                profile={userProfile}
                suggestions={false}
                placeholder="e.g. Hackathons, Poetry, Football…"
                onAdd={mutate(addInterest, 'interests', add)}
                onRemove={mutate(removeInterest, 'interests', remove)}
              />
            </>
          )}

          {tab === 'availability' && (
            <>
              <Section title="When are you free?" icon={CalendarDays} subtitle="Partners see this when proposing sessions">
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {WEEK_DAYS.map((d) => {
                    const on = form.days.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set('days', on ? form.days.filter((x) => x !== d) : WEEK_DAYS.filter((x) => x === d || form.days.includes(x)))}
                        className={`rounded-2xl border px-2 py-3 text-center text-sm font-bold transition ${on ? 'border-transparent bg-gradient-to-b from-emerald-400 to-teal-500 text-white shadow-md' : 'border-slate-200 text-slate-500 hover:border-slate-300 dark:border-white/10 dark:text-slate-400'}`}
                      >
                        <span className="block text-[10px] uppercase tracking-wider opacity-80">{d.slice(0, 3)}</span>
                        {on ? <Check size={16} className="mx-auto mt-1" /> : <span className="mt-1 block h-4" />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="field-label">Preferred time</span>
                    <input className="field" value={form.preferredTime} maxLength={200} placeholder="e.g. 4:30 PM – 6:00 PM" onChange={(e) => set('preferredTime', e.target.value)} />
                  </label>
                  <label className="block">
                    <span className="field-label">Favourite venue</span>
                    <select className="field" value={form.venue} onChange={(e) => set('venue', e.target.value)}>
                      <option value="">No preference</option>
                      {CAMPUS_VENUES.map((v) => <option key={v} value={v.slice(0, 100)}>{v}</option>)}
                    </select>
                  </label>
                </div>
              </Section>
              {saveBar}
            </>
          )}

          {tab === 'preferences' && (
            <>
              <Section title="Appearance" icon={isDark ? Moon : Sun}>
                <Switch id="pref-dark" checked={isDark} onChange={toggleTheme} label="Dark mode" description="Easy on the eyes for late-night study sessions." />
              </Section>
              <Section title="Notifications" icon={Bell}>
                <p className="text-sm text-slate-600 dark:text-slate-300">In-app notifications are always on. Turn on desktop alerts from the notifications page.</p>
                <Link to="/notifications" className="mt-3 inline-flex text-sm font-bold text-brand-600 hover:underline dark:text-brand-400">Notification settings →</Link>
              </Section>
              <Section title="Account" icon={KeyRound}>
                <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-white/[0.03]">
                  <Mail size={18} className="text-slate-400" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">College email</p>
                    <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{currentUser?.email}</p>
                  </div>
                  <Pill tone="emerald" className="ml-auto">Verified domain</Pill>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" onClick={sendReset}><KeyRound size={16} /> Send password reset email</Button>
                  <Button variant="ghost" onClick={async () => { await logout(); navigate('/login', { replace: true, state: { fromLogout: true } }); }}><LogOut size={16} /> Sign out</Button>
                </div>
              </Section>
            </>
          )}
        </div>

        {/* Live preview */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="surface overflow-hidden">
            <div className="h-20" style={{ backgroundImage: avatarGradient(getAvatarPreset(form.avatar, uid)) }} />
            <div className="-mt-10 px-5 pb-5">
              <div className="inline-block rounded-[1.4rem] bg-white p-1 dark:bg-slate-900">
                <Avatar name={form.fullName} uid={uid} avatarId={form.avatar} size="xl" />
              </div>
              <p className="mt-2 text-lg font-black text-slate-900 dark:text-white">{form.fullName || 'Your name'}</p>
              <p className="text-xs font-semibold text-slate-500">{form.headline || `${shortCourse(form.course)} · ${form.year.split('(')[0]}`}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {(userProfile?.skillsToTeach || []).slice(0, 4).map((s) => <SkillChip key={s} skill={s} size="sm" level={getSkillLevel(userProfile, s)} />)}
              </div>
              <p className="mt-3 text-[11px] font-semibold text-slate-400">Live preview · Lv {levelInfo.level} {levelInfo.name} · {xp.total} XP</p>
            </div>
          </div>

          <div className="surface p-5">
            <div className="flex items-center gap-4">
              <ProgressRing value={completion / 100} size={72} stroke={7} tone={completion === 100 ? 'emerald' : 'brand'}>
                <span className="text-sm font-black tabular-nums text-slate-900 dark:text-white">{completion}%</span>
              </ProgressRing>
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-white">Profile strength</p>
                <p className="text-xs text-slate-500">{completion === 100 ? 'Perfect — you unlocked Profile Pro!' : 'Complete the steps below'}</p>
              </div>
            </div>
            <ul className="mt-4 space-y-1.5">
              {checklist.map((c) => (
                <li key={c.id} className={`flex items-center gap-2 text-xs ${c.done ? 'text-slate-400 line-through' : 'font-semibold text-slate-700 dark:text-slate-200'}`}>
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full ${c.done ? 'bg-emerald-500 text-white' : 'border border-slate-300 dark:border-white/20'}`}>{c.done && <Check size={10} />}</span>
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ProfilePage;
