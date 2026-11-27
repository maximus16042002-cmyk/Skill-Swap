import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Send, Clock, CheckCircle2, XCircle, MessageCircle, CalendarPlus, Bookmark, BookmarkCheck,
  Share2, Globe, Sparkles, BookOpen, GraduationCap, Heart, CalendarDays,
  MapPin, Star, Award, UserPen, Undo2, Check, X, Info, Lock,
} from 'lucide-react';
import { Github, Linkedin, Instagram } from '../components/ui/BrandIcons';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/common/Button';
import { SkillChip, Pill, StarRating, Tabs, EmptyState, Section, Skeleton } from '../components/ui/primitives';
import { getIcon } from '../components/ui/iconRegistry';
import { MatchBadge } from '../components/features/StudentCard';
import SwapRequestModal from '../components/features/SwapRequestModal';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import {
  createSwapRequest,
  getLatestSwapRequestBetween,
  getUserProfile,
  updateSwapRequestStatus,
  cancelSwapRequest,
  toggleSavedStudent,
} from '../services/firestoreService';
import { calculateMatchScore, getMatchReasons } from '../utils/matching';
import { computeXp, getLevelInfo, evaluateAchievements, buildAchievementContext, TIER_STYLES } from '../utils/gamification';
import { getAvatarPreset, avatarGradient } from '../utils/avatars';
import { getSkillLevel } from '../utils/skillCatalog';
import { WEEK_DAYS, isDemoProfile } from '../utils/profile';
import { shortCourse, timeAgo, toDate, firstName, toMillis } from '../utils/format';
import { celebrate } from '../utils/celebrate';

const LINK_ICONS = { github: Github, linkedin: Linkedin, portfolio: Globe, instagram: Instagram };

const safeUrl = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

const RelationshipActions = ({ student, relation, onPropose, onSchedule, busy, onRespond, onWithdraw }) => {
  const navigate = useNavigate();
  if (student.isDemo) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
        <Lock size={14} /> Sample profile — requests are disabled
      </p>
    );
  }
  if (!relation || relation.status === 'cancelled') {
    return <Button onClick={onPropose} size="lg"><Send size={16} /> Send Swap Request</Button>;
  }
  if (relation.status === 'rejected') {
    return (
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <Pill tone="rose"><XCircle size={12} /> Previous Proposal Declined</Pill>
        <Button onClick={onPropose} variant="outline"><Send size={16} /> Propose a new swap</Button>
      </div>
    );
  }
  if (relation.status === 'pending' && relation.direction === 'sent') {
    return (
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <Pill tone="amber" dot><Clock size={12} /> Swap Request Pending</Pill>
        <Button variant="ghost" size="sm" onClick={onWithdraw} loading={busy}><Undo2 size={14} /> Withdraw request</Button>
      </div>
    );
  }
  if (relation.status === 'pending' && relation.direction === 'received') {
    return (
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <Pill tone="brand" dot>{firstName(student.fullName)} sent you a request</Pill>
        <div className="flex gap-2">
          <Button variant="success" onClick={() => onRespond('accepted')} loading={busy}><Check size={16} /> Accept Swap</Button>
          <Button variant="outline" onClick={() => onRespond('rejected')} disabled={busy}><X size={16} /> Decline</Button>
        </div>
      </div>
    );
  }
  // accepted
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Pill tone="emerald" dot><CheckCircle2 size={12} /> Swap Accepted!</Pill>
      <div className="flex gap-2">
        <Button onClick={() => navigate(`/messages/${relation.id}`)}><MessageCircle size={16} /> Message</Button>
        <Button variant="outline" onClick={onSchedule}><CalendarPlus size={16} /> Schedule</Button>
      </div>
    </div>
  );
};

const ReviewList = ({ reviews, rating }) => {
  const { students } = useAppData();
  if (!reviews.length) {
    return <EmptyState compact icon={Star} title="No reviews yet" description="Reviews appear after completed sessions." />;
  }
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="surface-muted p-5 text-center lg:sticky lg:top-24 lg:self-start">
        <p className="text-5xl font-black tabular-nums text-slate-900 dark:text-white">{rating.average.toFixed(1)}</p>
        <StarRating value={rating.average} size={18} className="mt-2 justify-center" />
        <p className="mt-1 text-xs font-semibold text-slate-500">{rating.count} review{rating.count === 1 ? '' : 's'}</p>
        <div className="mt-4 space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const n = rating.distribution[star - 1];
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-3 font-bold text-slate-500">{star}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${(n / rating.count) * 100}%` }} />
                </div>
                <span className="w-4 text-right tabular-nums text-slate-400">{n}</span>
              </div>
            );
          })}
        </div>
      </div>
      <ul className="space-y-3 lg:col-span-2">
        {reviews.map((r, i) => {
          const reviewer = students.find((s) => s.uid === r.reviewerId);
          return (
            <motion.li key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="surface-muted p-4">
              <div className="flex items-start gap-3">
                <Link to={`/student/${r.reviewerId}`}><Avatar name={r.reviewerName} uid={r.reviewerId} avatarId={reviewer?.avatar} size="sm" /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/student/${r.reviewerId}`} className="text-sm font-bold text-slate-900 hover:underline dark:text-white">{r.reviewerName}</Link>
                    <span className="text-[11px] font-semibold text-slate-400">{timeAgo(r.createdAt)}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <StarRating value={r.rating} size={12} />
                    {r.skill && <span className="text-[11px] font-semibold text-slate-500">· {r.skill}</span>}
                  </div>
                  {r.comment && <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{r.comment}</p>}
                  {r.tags?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.tags.map((t) => <span key={t} className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">{t}</span>)}
                    </div>
                  )}
                </div>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
};

const StudentProfilePage = () => {
  const { uid: targetUid } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { updateLocalProfile } = useAuth();
  const { students, me, uid, ready, ratings, reviewIndex, findRequestWith, errors } = useAppData();

  const [fetched, setFetched] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [fallbackRelation, setFallbackRelation] = useState(null);
  const [tab, setTab] = useState('overview');
  const [proposeOpen, setProposeOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isSelf = targetUid === uid;
  const fromDirectory = students.find((s) => s.uid === targetUid);
  const student = isSelf ? { ...me, uid } : (fromDirectory || fetched);

  // Profiles outside the live directory (e.g. directory unavailable) are fetched once.
  useEffect(() => {
    if (fromDirectory || isSelf || !ready.students) return;
    let alive = true;
    setFetching(true);
    getUserProfile(targetUid)
      .then((p) => alive && setFetched(p ? { ...p, uid: p.uid || targetUid, isDemo: isDemoProfile(targetUid) } : null))
      .finally(() => alive && setFetching(false));
    return () => { alive = false; };
  }, [targetUid, fromDirectory, isSelf, ready.students]);

  // If the live request listener failed, fall back to a one-off query.
  useEffect(() => {
    if (!errors.requests || isSelf || !uid) return;
    getLatestSwapRequestBetween(uid, targetUid).then(setFallbackRelation);
  }, [errors.requests, isSelf, uid, targetUid]);

  const latest = findRequestWith(targetUid) || fallbackRelation;
  const relation = latest ? { ...latest, direction: latest.senderId === uid ? 'sent' : 'received' } : null;

  const reviews = useMemo(
    () => [...(reviewIndex.received.get(targetUid) || [])].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)),
    [reviewIndex, targetUid]
  );
  const rating = ratings.get(targetUid) || null;
  const xp = student ? computeXp(student, reviews, reviewIndex.given.get(targetUid) || []).total : 0;
  const level = getLevelInfo(xp);
  const match = calculateMatchScore(me, student);
  const reasons = student && !isSelf ? getMatchReasons(me, student, rating) : [];
  const badges = student ? evaluateAchievements(buildAchievementContext({
    profile: student,
    reviewsReceived: reviews,
    reviewsGiven: reviewIndex.given.get(targetUid) || [],
  }), { publicOnly: true }) : [];
  const saved = (me?.savedStudents || []).includes(targetUid);

  if (!student) {
    if (!ready.students || fetching) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-3xl" />
          <div className="grid gap-4 md:grid-cols-3"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
        </div>
      );
    }
    return (
      <div className="surface">
        <EmptyState icon={Info} title="Student not found" description="This profile may have been removed or the link is incorrect." action={<Link to="/discover" className="font-bold text-brand-600">Back to Discover</Link>} />
      </div>
    );
  }

  const preset = getAvatarPreset(student.avatar, student.uid);
  const theyTeach = new Set(match.matchedTheyTeach.map((s) => s.toLowerCase()));
  const iTeach = new Set(match.matchedICanTeach.map((s) => s.toLowerCase()));
  const days = student.availability?.days || [];
  const activeToday = Date.now() - toMillis(student.lastActiveAt) < 24 * 3600000;

  const handleSendRequest = async ({ offeredSkills, requestedSkills, message }) => {
    setSubmitting(true);
    try {
      await createSwapRequest({
        senderId: uid,
        senderName: me?.fullName,
        receiverId: student.uid,
        receiverName: student.fullName,
        senderSkillsToTeach: me?.skillsToTeach || [],
        senderSkillsToLearn: me?.skillsToLearn || [],
        receiverSkillsToTeach: student.skillsToTeach || [],
        receiverSkillsToLearn: student.skillsToLearn || [],
        message,
        offeredSkills,
        requestedSkills,
        senderCourse: me?.course,
        receiverCourse: student.course,
      });
      setProposeOpen(false);
      toast.success('Swap request sent!', { description: `${firstName(student.fullName)} will get a notification.` });
    } catch (err) {
      toast.error('Could not send request', { description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const respond = async (status) => {
    setBusy(true);
    try {
      await updateSwapRequestStatus(relation.id, status, uid);
      if (status === 'accepted') {
        celebrate();
        toast.success(`You and ${firstName(student.fullName)} are swap partners!`, { action: { label: 'Say hello', onClick: () => navigate(`/messages/${relation.id}`) } });
      } else {
        toast.info('Request declined');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    setBusy(true);
    try {
      await cancelSwapRequest(relation.id, uid);
      toast.info('Request withdrawn');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleSave = async () => {
    const list = me?.savedStudents || [];
    updateLocalProfile({ savedStudents: saved ? list.filter((id) => id !== targetUid) : [...list, targetUid] });
    try {
      await toggleSavedStudent(uid, targetUid, !saved);
    } catch (err) {
      updateLocalProfile({ savedStudents: list });
      toast.error(err.message);
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${student.fullName} on Skill Swap`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Profile link copied');
      }
    } catch (e) {
      // share sheet dismissed
    }
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => (window.history.length > 2 ? navigate(-1) : navigate('/discover'))} className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white">
        <ArrowLeft size={16} /> Back to Discover
      </button>

      {/* Hero */}
      <section className="surface overflow-hidden">
        <div className="relative h-36 sm:h-44" style={{ backgroundImage: avatarGradient(preset) }}>
          <div className="bg-grid absolute inset-0 opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
          <div className="absolute right-4 top-4 flex gap-2">
            {!isSelf && !student.isDemo && (
              <button type="button" onClick={toggleSave} className="rounded-xl bg-black/25 p-2.5 text-white backdrop-blur transition hover:bg-black/40" aria-label={saved ? 'Unsave' : 'Save'} aria-pressed={saved}>
                {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
              </button>
            )}
            <button type="button" onClick={share} className="rounded-xl bg-black/25 p-2.5 text-white backdrop-blur transition hover:bg-black/40" aria-label="Share profile"><Share2 size={18} /></button>
          </div>
        </div>
        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-14 w-fit rounded-[1.75rem] bg-white p-1.5 shadow-lift dark:bg-slate-900">
            <Avatar name={student.fullName} uid={student.uid} avatarId={student.avatar} size="2xl" online={activeToday} />
          </div>
          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">{student.fullName}</h1>
                  {student.isDemo ? <Pill>Sample profile</Pill> : <Pill tone="gold">Lv {level.level} · {level.name}</Pill>}
                </div>
                {student.headline && <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">{student.headline}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5"><GraduationCap size={14} /> {shortCourse(student.course)} · {String(student.year || '').split('(')[0].trim()}</span>
                  {rating ? <StarRating value={rating.average} size={13} showValue count={rating.count} /> : <span>No reviews yet</span>}
                  {activeToday && <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active today</span>}
                </div>
                {student.links && Object.entries(student.links).some(([, v]) => safeUrl(v)) && (
                  <div className="mt-3 flex gap-1.5">
                    {Object.entries(student.links).filter(([, v]) => safeUrl(v)).map(([k, v]) => {
                      const Icon = LINK_ICONS[k] || Globe;
                      return (
                        <a key={k} href={safeUrl(v)} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-brand-300 hover:text-brand-600 dark:border-white/10 dark:hover:text-brand-300" aria-label={k}>
                          <Icon size={15} />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0">
              {isSelf ? (
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <Pill tone="violet">This is how classmates see you</Pill>
                  <Button variant="outline" onClick={() => navigate('/profile')}><UserPen size={16} /> Edit profile</Button>
                </div>
              ) : (
                <RelationshipActions
                  student={student}
                  relation={relation}
                  busy={busy}
                  onPropose={() => setProposeOpen(true)}
                  onSchedule={() => setScheduleOpen(true)}
                  onRespond={respond}
                  onWithdraw={withdraw}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {!isSelf && (
          <div className="surface flex items-center gap-3 p-4">
            <MatchBadge score={match.score} size={48} />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Match</p>
              <p className="text-sm font-black text-slate-900 dark:text-white">{match.isTwoWay ? 'Two-way' : match.score ? 'One-way' : 'No overlap'}</p>
            </div>
          </div>
        )}
        <div className="surface p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Reputation</p>
          <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{rating ? `${rating.average.toFixed(1)}★` : '—'}</p>
          <p className="text-xs text-slate-500">{reviews.length} peer review{reviews.length === 1 ? '' : 's'}</p>
        </div>
        <div className="surface p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Experience</p>
          <p className="mt-1 text-xl font-black tabular-nums text-slate-900 dark:text-white">{xp} XP</p>
          <p className="text-xs text-slate-500">{level.name}</p>
        </div>
        <div className="surface p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Member since</p>
          <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{toDate(student.createdAt)?.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) || '—'}</p>
          <p className="text-xs text-slate-500">{badges.filter((b) => b.unlocked).length} badges earned</p>
        </div>
      </div>

      <Tabs
        layoutId="profile-tabs"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview', icon: BookOpen },
          { id: 'reviews', label: 'Reviews', icon: Star, count: reviews.length },
          { id: 'badges', label: 'Badges', icon: Award, count: badges.filter((b) => b.unlocked).length },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Section title={`About ${firstName(student.fullName)}`} icon={BookOpen}>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">{student.bio || 'This student hasn’t written a bio yet.'}</p>
            </Section>

            <Section title="Skills they can teach" icon={GraduationCap} subtitle={theyTeach.size ? 'Highlighted skills are on your wishlist' : undefined}>
              <div className="flex flex-wrap gap-2">
                {(student.skillsToTeach || []).map((s) => <SkillChip key={s} skill={s} highlight={theyTeach.has(s.toLowerCase())} level={getSkillLevel(student, s)} />)}
                {!(student.skillsToTeach || []).length && <p className="text-sm text-slate-500">No teaching skills listed yet.</p>}
              </div>
            </Section>

            <Section title="Wants to learn" icon={Sparkles} subtitle={iTeach.size ? 'Highlighted skills are ones you teach' : undefined}>
              <div className="flex flex-wrap gap-2">
                {(student.skillsToLearn || []).map((s) => <SkillChip key={s} skill={s} highlight={iTeach.has(s.toLowerCase())} />)}
                {!(student.skillsToLearn || []).length && <p className="text-sm text-slate-500">No learning goals listed yet.</p>}
              </div>
            </Section>
          </div>

          <div className="space-y-6">
            {!isSelf && (
              <Section title="Why you match" icon={Heart}>
                {reasons.length ? (
                  <ul className="space-y-2.5">
                    {reasons.map((r) => (
                      <li key={r} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" /> {r}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">No direct skill overlap yet — you can still propose a swap and introduce yourself!</p>
                )}
              </Section>
            )}

            <Section title="Availability" icon={CalendarDays}>
              <div className="grid grid-cols-7 gap-1">
                {WEEK_DAYS.map((d) => {
                  const on = days.includes(d);
                  return (
                    <div key={d} className={`rounded-lg py-2 text-center text-[10px] font-black uppercase ${on ? 'bg-gradient-to-b from-emerald-400 to-teal-500 text-white shadow-sm' : 'bg-slate-100 text-slate-400 dark:bg-white/[0.04]'}`} title={d}>
                      {d.slice(0, 2)}
                    </div>
                  );
                })}
              </div>
              {student.availability?.preferredTime && <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300"><Clock size={14} /> {student.availability.preferredTime}</p>}
              {student.availability?.venue && <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300"><MapPin size={14} /> {student.availability.venue}</p>}
            </Section>

            {(student.interests || []).length > 0 && (
              <Section title="Interests" icon={Heart}>
                <div className="flex flex-wrap gap-1.5">
                  {student.interests.map((i) => <span key={i} className="chip border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300">{i}</span>)}
                </div>
              </Section>
            )}
          </div>
        </div>
      )}

      {tab === 'reviews' && <ReviewList reviews={reviews} rating={rating} />}

      {tab === 'badges' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => {
            const Icon = getIcon(b.icon, Award);
            return (
              <div key={b.id} className={`surface flex items-center gap-3 p-4 ${b.unlocked ? '' : 'opacity-50 grayscale'}`}>
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-slate-900 ${TIER_STYLES[b.tier].ring}`}><Icon size={20} /></span>
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900 dark:text-white">{b.name}</p>
                  <p className="text-xs text-slate-500">{b.unlocked ? b.description : `Locked · ${b.value}/${b.target}`}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SwapRequestModal
        open={proposeOpen}
        onClose={() => setProposeOpen(false)}
        title={`Propose a Skill Swap with ${firstName(student.fullName)}`}
        me={{ ...me, uid }}
        student={student}
        submitting={submitting}
        onSubmit={handleSendRequest}
      />
      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} initialRequestId={relation?.status === 'accepted' ? relation.id : null} />
    </div>
  );
};

export default StudentProfilePage;
