import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import { buttonClass } from '../components/common/buttonStyles';
import Email from '../components/ui/Email';
import SkillInput from '../components/ui/SkillInput';
import DesktopAlerts from '../components/features/DesktopAlerts';
import SwapSlip from '../components/swap/SwapSlip';
import { Choice, PageHeader, ProgressBar, Switch, Tabs } from '../components/ui/primitives';
import {
  updateUserProfile,
  addTeachingSkill,
  removeTeachingSkill,
  addLearningSkill,
  removeLearningSkill,
  addInterest,
  removeInterest,
} from '../services/firestoreService';
import { AVATAR_PRESETS, getAvatarPreset } from '../utils/avatars';
import { PROFICIENCY_LEVELS, skillLevelKey, getSkillLevel } from '../utils/skillCatalog';
import { calculateProfileCompletion, getProfileChecklist, WEEK_DAYS, ACADEMIC_YEARS } from '../utils/profile';
import { CAMPUS_VENUES } from '../utils/sessions';
import { COURSES } from '../utils/constants';
import { shortCourse } from '../utils/format';

const TABS = [
  { id: 'profile', label: 'About you' },
  { id: 'skills', label: 'Skills' },
  { id: 'availability', label: 'Free days' },
  { id: 'preferences', label: 'Preferences' },
];
const LINK_FIELDS = [
  ['github', 'GitHub', 'https://github.com/username'],
  ['linkedin', 'LinkedIn', 'https://linkedin.com/in/username'],
  ['portfolio', 'Your website', 'https://your-site.com'],
  ['instagram', 'Instagram', 'https://instagram.com/username'],
];
const NO_LINKS = { github: '', linkedin: '', portfolio: '', instagram: '' };
const MAX_SKILLS = 30;
const LEVELS = [['', 'No level'], ...PROFICIENCY_LEVELS.map((l) => [l.id, l.label])];

/** The saved profile as this form edits it. */
const formFrom = (p) => ({
  fullName: p.fullName || '',
  headline: p.headline || '',
  course: p.course || COURSES[0],
  year: p.year || ACADEMIC_YEARS[2],
  bio: p.bio || '',
  avatar: p.avatar || '',
  links: { ...NO_LINKS, ...(p.links || {}) },
  days: p.availability?.days || [],
  preferredTime: p.availability?.preferredTime || '',
  venue: p.availability?.venue || '',
});

/** A list kept in the drop-downs, plus whatever is already saved. */
const withCurrent = (options, current) => (options.includes(current) || !current ? options : [current, ...options]);
const venueOptions = (current) => [['', 'Anywhere'], ...withCurrent(CAMPUS_VENUES.map((v) => v.slice(0, 100)), current).map((v) => [v, v.replace(' — ', ', ')])];

const Part = ({ id, title, note, children }) => (
  <section aria-labelledby={id} className="border-t border-line pt-7 first:border-0 first:pt-0">
    <h2 id={id} className="text-2xl font-bold">{title}</h2>
    {note && <p className="mt-1 text-base text-muted">{note}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

const SkillPart = ({ id, title, note, label, placeholder, skills, levelOf, onLevel, onAdd, onRemove, extra, suggestions = true }) => {
  const full = skills.length >= MAX_SKILLS;
  return (
    <Part id={id} title={title} note={note}>
      <label htmlFor={`${id}-add`} className="field-label">{label}</label>
      <SkillInput id={`${id}-add`} onAdd={onAdd} existing={skills} extraSuggestions={extra} suggestions={suggestions} placeholder={placeholder} disabled={full} />
      {full && <p className="mt-2 text-base text-muted">{MAX_SKILLS} is the most you can list. Remove one to add another.</p>}
      {skills.length > 0 && (
        <ul className="mt-5 border-t border-line">
          {skills.map((s) => (
            <li key={s} className="flex items-center gap-2 border-b border-line py-1.5">
              <span className="min-w-0 flex-1 text-lg font-semibold leading-snug [overflow-wrap:anywhere]">{s}</span>
              {onLevel && (
                <select value={levelOf(s)?.id || ''} onChange={(e) => onLevel(s, e.target.value || null)} aria-label={`How well you know ${s}`} className={`min-h-11 cursor-pointer rounded-lg bg-page px-1.5 text-base ${levelOf(s) ? 'text-ink' : 'text-muted'}`}>
                  {LEVELS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                </select>
              )}
              <Button variant="ghost" size="icon" onClick={() => onRemove(s)} aria-label={`Remove ${s}`}><X size={19} aria-hidden="true" /></Button>
            </li>
          ))}
        </ul>
      )}
    </Part>
  );
};

const ProfilePage = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser, userProfile, updateLocalProfile, logout, resetPassword } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { peers, levelInfo, xp } = useAppData();
  const uid = currentUser?.uid;
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'profile';
  const openTab = (id) => setParams(id === 'profile' ? {} : { tab: id }, { replace: true });

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Start editing once the profile arrives. Later live updates don't overwrite what you're typing.
  useEffect(() => {
    if (userProfile && !form) setForm(formFrom(userProfile));
  }, [userProfile, form]);

  const campusSkills = useMemo(() => Array.from(new Set(peers.flatMap((p) => [...(p.skillsToTeach || []), ...(p.skillsToLearn || [])]))), [peers]);
  if (!form) return null;

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };
  const dirty = JSON.stringify(form) !== JSON.stringify(formFrom(userProfile || {}));
  const draft = { ...userProfile, ...form, availability: { days: form.days, preferredTime: form.preferredTime, venue: form.venue } };
  const completion = calculateProfileCompletion(draft);
  const checklist = getProfileChecklist(draft);

  const save = async () => {
    const links = Object.fromEntries(Object.entries(form.links).map(([k, v]) => [k, v.trim().slice(0, 200)]));
    const badLink = Object.keys(links).find((k) => links[k] && !/^https?:\/\//i.test(links[k]));
    const noName = form.fullName.trim().length < 2;
    if (noName || badLink) {
      setErrors({ ...(noName && { fullName: 'Enter your full name' }), ...(badLink && { [badLink]: 'Start this with https://' }) });
      openTab('profile');
      setTimeout(() => document.getElementById(noName ? 'full-name' : `link-${badLink}`)?.focus(), 50);
      return;
    }
    const payload = {
      fullName: form.fullName.trim().slice(0, 100),
      headline: form.headline.trim().slice(0, 120),
      course: form.course,
      year: form.year,
      bio: form.bio.trim().slice(0, 1000),
      avatar: form.avatar,
      links,
      availability: { days: form.days, preferredTime: form.preferredTime.trim().slice(0, 200), venue: form.venue.slice(0, 100) },
    };
    setSaving(true);
    updateLocalProfile(payload);
    try {
      await updateUserProfile(uid, payload);
      setForm(formFrom({ ...userProfile, ...payload }));
      toast.success('Profile saved');
    } catch (err) {
      toast.error('Couldn’t save your profile', { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  // Skills and interests are saved as soon as you change them.
  const mutate = (fn, key, makeNext) => async (skill) => {
    try {
      const clean = await fn(uid, skill);
      updateLocalProfile({ [key]: makeNext(userProfile?.[key] || [], clean || skill) });
      return true;
    } catch (err) {
      toast.error('Couldn’t save that', { description: err.message });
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
      toast.error('Couldn’t save that', { description: err.message });
    }
  };

  const sendReset = async () => {
    try {
      await resetPassword(currentUser.email);
      toast.success('Check your inbox', { description: `We sent a reset link to ${currentUser.email}.` });
    } catch (err) {
      toast.error('Couldn’t send the email', { description: err.message });
    }
  };

  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true, state: { fromLogout: true } });
  };

  return (
    <div>
      <PageHeader
        title="Your profile"
        description="Your skills, interests and free days decide who you’re matched with."
        actions={<Link to={`/student/${uid}`} className={buttonClass({ variant: 'outline', size: 'lg' })}>See your public profile</Link>}
      />
      <Tabs layoutId="profile-tabs" label="Your profile" value={tab} onChange={openTab} tabs={TABS} />

      <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-9">
          {tab === 'profile' && (
            <>
              <Part id="basics" title="The basics">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input label="Full name" id="full-name" value={form.fullName} maxLength={100} autoComplete="name" onChange={(e) => set('fullName', e.target.value)} error={errors.fullName} className="sm:col-span-2" />
                  <Input label="In one line" id="headline" value={form.headline} maxLength={120} placeholder="React mentor who wants to draw better" helperText="Shown under your name." onChange={(e) => set('headline', e.target.value)} className="sm:col-span-2" />
                  <Select label="Course" id="course" value={form.course} onChange={(e) => set('course', e.target.value)} options={withCurrent(COURSES, form.course)} />
                  <Select label="Year" id="year" value={form.year} onChange={(e) => set('year', e.target.value)} options={withCurrent(ACADEMIC_YEARS, form.year)} />
                  <div className="sm:col-span-2">
                    <label htmlFor="bio" className="field-label">About you</label>
                    <textarea id="bio" className="field resize-none" rows={5} maxLength={1000} value={form.bio} placeholder="What do you like teaching? What are you curious about?" onChange={(e) => set('bio', e.target.value)} />
                    {form.bio.length > 800 && <p className="mt-1.5 text-[15px] tabular-nums text-muted">{1000 - form.bio.length} letters left</p>}
                  </div>
                </div>
              </Part>

              <Part id="colour" title="Your colour" note="It sits behind your initials everywhere on Skill Swap.">
                <div className="flex flex-wrap gap-3">
                  {AVATAR_PRESETS.map((p) => {
                    const on = getAvatarPreset(form.avatar, uid).id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => set('avatar', p.id)}
                        aria-label={p.name}
                        aria-pressed={on}
                        title={p.name}
                        className={`flex h-12 w-12 items-center justify-center !rounded-full text-ink-950 ring-offset-[3px] ring-offset-page ${on ? 'ring-[3px] ring-ink' : 'hover:ring-2 hover:ring-edge'}`}
                        style={{ backgroundColor: p.color }}
                      >
                        {on && <Check size={22} strokeWidth={2.6} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </Part>

              <Part id="links" title="Links" note="Fill in the ones you want on your public profile.">
                <div className="grid gap-5 sm:grid-cols-2">
                  {LINK_FIELDS.map(([id, label, placeholder]) => (
                    <Input key={id} label={label} id={`link-${id}`} type="url" inputMode="url" value={form.links[id]} maxLength={200} placeholder={placeholder} error={errors[id]} onChange={(e) => { set('links', { ...form.links, [id]: e.target.value }); setErrors({}); }} />
                  ))}
                </div>
              </Part>
            </>
          )}

          {tab === 'skills' && (
            <>
              <section aria-label="Your slip">
                <SwapSlip
                  size="lg"
                  stacked
                  max={6}
                  fill="solid"
                  get={userProfile?.skillsToLearn || []}
                  give={userProfile?.skillsToTeach || []}
                  getLabel="You want to learn"
                  giveLabel="You can teach"
                  getHint="Nothing to learn yet. Add something below."
                  giveHint="Nothing to teach yet. Add something below."
                />
                <p className="mt-3 text-base text-muted">This is your slip. Changes on this page are saved straight away.</p>
              </section>
              <SkillPart
                id="teach"
                title="What you can teach"
                note="Add a level so people know what to expect."
                label="Add a skill you can teach"
                placeholder="Python, Figma, French"
                skills={userProfile?.skillsToTeach || []}
                levelOf={(s) => getSkillLevel(userProfile, s)}
                onLevel={setLevel}
                extra={campusSkills}
                onAdd={mutate(addTeachingSkill, 'skillsToTeach', add)}
                onRemove={mutate(removeTeachingSkill, 'skillsToTeach', remove)}
              />
              <SkillPart
                id="learn"
                title="What you want to learn"
                note="We look for people who teach these."
                label="Add a skill you want to learn"
                placeholder="Guitar, statistics, public speaking"
                skills={userProfile?.skillsToLearn || []}
                extra={campusSkills}
                onAdd={mutate(addLearningSkill, 'skillsToLearn', add)}
                onRemove={mutate(removeLearningSkill, 'skillsToLearn', remove)}
              />
              <SkillPart
                id="interests"
                title="Interests"
                note="People who share these move up your matches."
                label="Add an interest"
                placeholder="Hackathons, poetry, football"
                suggestions={false}
                skills={userProfile?.interests || []}
                onAdd={mutate(addInterest, 'interests', add)}
                onRemove={mutate(removeInterest, 'interests', remove)}
              />
            </>
          )}

          {tab === 'availability' && (
            <Part id="free-days" title="When are you free?" note="People see this before they suggest a time.">
              <fieldset>
                <legend className="field-label">Free on</legend>
                <div className="flex flex-wrap gap-2">
                  {WEEK_DAYS.map((d) => {
                    const on = form.days.includes(d);
                    return <Choice key={d} on={on} onClick={() => set('days', on ? form.days.filter((x) => x !== d) : WEEK_DAYS.filter((x) => x === d || form.days.includes(x)))}>{d}</Choice>;
                  })}
                </div>
              </fieldset>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Input label="What time suits you?" id="preferred-time" value={form.preferredTime} maxLength={200} placeholder="After 4:30 PM" onChange={(e) => set('preferredTime', e.target.value)} />
                <Select label="Where do you like to meet?" id="venue" value={form.venue} onChange={(e) => set('venue', e.target.value)} options={venueOptions(form.venue)} />
              </div>
            </Part>
          )}

          {tab === 'preferences' && (
            <>
              <Part id="look" title="How it looks">
                <Switch id="pref-dark" checked={isDark} onChange={toggleTheme} label="Dark mode" description="Easier on the eyes at night." />
              </Part>
              <Part id="alerts" title="Notifications" note="New ones always wait for you under the bell.">
                <DesktopAlerts id="pref-alerts" />
              </Part>
              <Part id="account" title="Your account">
                <p className="text-lg leading-snug"><Email>{currentUser?.email}</Email></p>
                <p className="text-base text-muted">You sign in with this college email. It can’t be changed.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" onClick={sendReset}>Email me a password reset link</Button>
                  <Button variant="ghost" onClick={signOut}>Sign out</Button>
                </div>
              </Part>
            </>
          )}

          {dirty && (
            <div className="sticky bottom-[4.75rem] z-20 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-ink py-2.5 pl-4 pr-2.5 text-page shadow-lift lg:bottom-5" role="status">
              <p className="mr-auto text-base font-semibold">You have unsaved changes</p>
              <button type="button" onClick={() => { setForm(null); setErrors({}); }} className="min-h-11 rounded-lg px-3 text-base font-semibold !outline-page hover:bg-page/10">Discard</button>
              <button type="button" onClick={save} disabled={saving} className="min-h-11 rounded-lg bg-page px-4 text-base font-semibold text-ink !outline-page hover:bg-page/90 disabled:opacity-60">{saving ? 'Saving' : 'Save changes'}</button>
            </div>
          )}
        </div>

        <aside className="space-y-9 lg:sticky lg:top-24 lg:self-start">
          <section aria-label="Preview">
            <Avatar name={form.fullName} uid={uid} avatarId={form.avatar} size="xl" />
            <p className="mt-3 text-2xl font-bold leading-tight [overflow-wrap:anywhere]">{form.fullName || 'Your name'}</p>
            {form.headline && <p className="mt-1 text-base leading-snug [overflow-wrap:anywhere]">{form.headline}</p>}
            <p className="mt-1 text-base text-muted">
              {shortCourse(form.course)}, {form.year.split('(')[0].trim().replace('Year', 'year')}
              <span className="block">{levelInfo.name}, {xp.total} XP</span>
            </p>
          </section>
          <section aria-labelledby="strength">
            <h2 id="strength" className="text-xl font-bold">{completion === 100 ? 'Your profile is complete' : `Your profile is ${completion}% done`}</h2>
            <ProgressBar value={completion / 100} className="mt-3" />
            {completion === 100 ? (
              <p className="mt-3 text-base text-muted">You earned the Profile Pro badge for it.</p>
            ) : (
              <ul className="mt-3 space-y-1.5 text-base">
                {checklist.map((c) => (
                  <li key={c.id} className={`flex gap-2.5 ${c.done ? 'text-muted' : 'font-semibold'}`}>
                    {c.done ? <Check size={19} className="mt-0.5 shrink-0" aria-label="Done:" /> : <span className="mx-[3px] mt-[6px] h-[13px] w-[13px] shrink-0 rounded-full border-2 border-edge" aria-hidden="true" />}
                    {c.label}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};

export default ProfilePage;
