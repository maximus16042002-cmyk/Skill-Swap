import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Check, Globe, Share2, Star } from 'lucide-react';
import { Github, Linkedin, Instagram } from '../components/ui/BrandIcons';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/common/Button';
import { buttonClass } from '../components/common/buttonStyles';
import SwapSlip from '../components/swap/SwapSlip';
import { SaveButton } from '../components/features/SwapAction';
import { useSwapRequest } from '../components/features/useSwapRequest';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import { SkillChip, StarRating, EmptyState, Skeleton } from '../components/ui/primitives';
import { getIcon } from '../components/ui/iconRegistry';
import {
  getLatestSwapRequestBetween,
  getUserProfile,
  updateSwapRequestStatus,
  cancelSwapRequest,
  toggleSavedStudent,
} from '../services/firestoreService';
import { calculateMatchScore, getMatchReasons, getSharedInterests } from '../utils/matching';
import { computeXp, getLevelInfo, evaluateAchievements, buildAchievementContext } from '../utils/gamification';
import { getSkillLevel } from '../utils/skillCatalog';
import { swapFromMySide } from '../utils/swaps';
import { WEEK_DAYS, isDemoProfile } from '../utils/profile';
import { shortCourse, timeAgo, toDate, firstName, joinWords, pluralize, toMillis, safeUrl } from '../utils/format';
import { collegeLabel } from '../utils/constants';
import { usePageTitle } from '../hooks/usePageTitle';

const LINKS = { github: ['GitHub', Github], linkedin: ['LinkedIn', Linkedin], portfolio: ['Website', Globe], instagram: ['Instagram', Instagram] };
const NAME_LINK = '-my-2.5 inline-block py-2.5 font-bold hover:underline hover:decoration-2 hover:underline-offset-4';

const Heading = ({ id, children }) => <h2 id={id} className="text-2xl font-bold">{children}</h2>;

const SkillRows = ({ title, skills, matched, note, tone, levels, empty }) => (
  <section>
    <Heading>{title}</Heading>
    {skills.length ? (
      <ul className="mt-3 border-t border-line">
        {skills.map((skill) => (
          <li key={skill} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
            <span className="min-w-0 text-lg font-semibold leading-snug [overflow-wrap:anywhere]">
              {skill}
              {matched.has(skill.toLowerCase()) && <span className={`block text-base font-normal ${tone}`}>{note}</span>}
            </span>
            {levels?.(skill) && <span className="shrink-0 text-base text-muted">{levels(skill).label}</span>}
          </li>
        ))}
      </ul>
    ) : <p className="mt-2 text-lg text-muted">{empty}</p>}
  </section>
);

const Reviews = ({ reviews, rating }) => {
  const { students } = useAppData();
  return (
    <section aria-labelledby="reviews">
      <Heading id="reviews">Reviews</Heading>
      {!reviews.length ? (
        <p className="mt-2 text-lg text-muted">None yet. People can review each other once they’ve both marked a session as done.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-x-12 gap-y-5">
            <div className="flex items-center gap-4">
              <p className="text-[3.5rem] font-bold leading-none tabular-nums">{rating.average.toFixed(1)}</p>
              <p className="text-base text-muted"><StarRating value={rating.average} size={20} /><span className="block">from {pluralize(rating.count, 'review')}</span></p>
            </div>
            <ul className="w-full max-w-64 text-base leading-snug">
              {[5, 4, 3, 2, 1].map((star) => {
                const n = rating.distribution[star - 1];
                return (
                  <li key={star} className="flex items-center gap-3 tabular-nums" aria-label={`${pluralize(star, 'star')}: ${n}`}>
                    <span className="w-2.5 text-muted">{star}</span>
                    <span className="h-2 flex-1 bg-line"><span className="block h-full bg-ink" style={{ width: `${(n / rating.count) * 100}%` }} /></span>
                    <span className="w-4 text-right text-muted">{n}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ul className="mt-6 border-t border-line">
            {reviews.map((r) => (
              <li key={r.id} className="border-b border-line py-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Avatar name={r.reviewerName} uid={r.reviewerId} avatarId={students.find((s) => s.uid === r.reviewerId)?.avatar} size="md" />
                  <p className="min-w-0 flex-1 text-lg leading-snug">
                    <Link to={`/student/${r.reviewerId}`} className={`${NAME_LINK} [overflow-wrap:anywhere]`}>{r.reviewerName}</Link>
                    <span className="block text-base text-muted">{[r.skill, timeAgo(r.createdAt)].filter(Boolean).join(', ')}</span>
                  </p>
                  <StarRating value={r.rating} size={18} />
                </div>
                {r.comment && <p className="mt-3 max-w-2xl text-lg leading-snug [overflow-wrap:anywhere]">“{r.comment}”</p>}
                {r.tags?.length > 0 && <p className="mt-2 text-base text-muted">{joinWords(r.tags.map((t, i) => (i ? t.toLowerCase() : t)))}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};

const FreeDays = ({ availability = {}, who }) => {
  const days = availability.days || [];
  const time = availability.preferredTime;
  const place = String(availability.venue || '').replace(' — ', ', ');
  return (
    <section>
      <Heading>Free days</Heading>
      <ul className="mt-3 grid grid-cols-7 gap-1">
        {WEEK_DAYS.map((d) => {
          const on = days.includes(d);
          return (
            <li key={d} className={`rounded-md py-2 text-center text-[15px] leading-none ${on ? 'bg-ink font-semibold text-page' : 'bg-sunk text-muted'}`}>
              {d.slice(0, 3)}<span className="sr-only">{on ? ', free' : ', not free'}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-base text-muted">
        {!days.length && <span className="block">{who} listed any free days yet.</span>}
        {time && <span className="block">{time}</span>}
        {place && <span className="block">{place}</span>}
      </p>
    </section>
  );
};

const StudentProfilePage = () => {
  const { uid: targetUid } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { updateLocalProfile } = useAuth();
  const { students, me, uid, ready, ratings, reviewIndex, findRequestWith, errors } = useAppData();
  const { ask, dialog } = useSwapRequest();

  const [fetched, setFetched] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [fallbackRelation, setFallbackRelation] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());

  const isSelf = targetUid === uid;
  const fromDirectory = students.find((s) => s.uid === targetUid);
  const student = isSelf ? { ...me, uid } : (fromDirectory || fetched);
  usePageTitle(student?.fullName || 'Student');

  // Profiles outside the live directory (e.g. directory unavailable) are fetched once.
  useEffect(() => {
    if (fromDirectory || isSelf || !ready.students) return undefined;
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

  const reviews = useMemo(
    () => [...(reviewIndex.received.get(targetUid) || [])].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)),
    [reviewIndex, targetUid],
  );

  if (!student) {
    if (!ready.students || fetching) {
      return (
        <div className="grid gap-x-16 gap-y-8 pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" role="status" aria-label="Loading profile">
          <div className="space-y-4"><Skeleton className="h-24 w-24 !rounded-full" /><Skeleton className="h-12 w-3/4" /><Skeleton className="h-6 w-1/2" /></div>
          <div className="space-y-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
        </div>
      );
    }
    return (
      <EmptyState
        title="We can’t find that student"
        description="The link may be wrong, or they may have left Skill Swap."
        action={<Link to="/discover" className={buttonClass({ size: 'lg' })}>See who’s here</Link>}
      />
    );
  }

  const them = firstName(student.fullName);
  const rating = ratings.get(targetUid) || null;
  const given = reviewIndex.given.get(targetUid) || [];
  const xp = computeXp(student, reviews, given).total;
  const badges = evaluateAchievements(
    buildAchievementContext({ profile: student, reviewsReceived: reviews, reviewsGiven: given }),
    { publicOnly: true },
  ).filter((b) => b.unlocked);

  const match = calculateMatchScore(me, student);
  const latest = isSelf ? null : findRequestWith(targetUid) || fallbackRelation;
  const incoming = latest?.receiverId === uid;
  const accepted = latest?.status === 'accepted';
  const pending = latest?.status === 'pending';
  const swap = accepted || pending ? swapFromMySide(latest, uid) : { get: match.matchedTheyTeach, give: match.matchedICanTeach };
  const saved = (me?.savedStudents || []).includes(targetUid);
  const sharedInterests = new Set(isSelf ? [] : getSharedInterests(me, student).map((i) => i.toLowerCase()));
  const lower = (list) => new Set((isSelf ? [] : list).map((s) => s.toLowerCase()));
  const links = Object.entries(student.links || {}).filter(([k, v]) => LINKS[k] && safeUrl(v));
  const joined = toDate(student.createdAt)?.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const run = async (save, message) => {
    setBusy(true);
    try {
      await save();
      toast.success(message);
    } catch (err) {
      toast.error('Couldn’t save that', { description: err.message });
    } finally {
      setBusy(false);
    }
  };
  const answer = (status) => run(
    () => updateSwapRequestStatus(latest.id, status, uid),
    status === 'accepted' ? `You’re swapping with ${them}` : `You declined ${them}’s request`,
  );
  const withdraw = () => run(() => cancelSwapRequest(latest.id, uid), 'You took your request back');

  const toggleSave = async () => {
    const list = me?.savedStudents || [];
    updateLocalProfile({ savedStudents: saved ? list.filter((id) => id !== targetUid) : [...list, targetUid] });
    try {
      await toggleSavedStudent(uid, targetUid, !saved);
    } catch (err) {
      updateLocalProfile({ savedStudents: list });
      toast.error('Couldn’t save that', { description: err.message });
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${student.fullName} on Skill Swap`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied');
      }
    } catch {
      // They closed the share sheet.
    }
  };

  const actions = () => {
    if (isSelf) return <Link to="/profile" className={buttonClass({ size: 'lg' })}>Edit your profile</Link>;
    if (student.isDemo) return <p className="text-lg text-muted">This is a sample profile, so requests are switched off.</p>;
    if (accepted) {
      return (
        <>
          <Link to={`/messages/${latest.id}`} className={buttonClass({ size: 'lg' })}>Message</Link>
          <Button size="lg" variant="outline" onClick={() => setScheduleOpen(true)}>Schedule</Button>
        </>
      );
    }
    if (pending && incoming) {
      return (
        <>
          <Button size="lg" disabled={busy} onClick={() => answer('accepted')}>Accept</Button>
          <Button size="lg" variant="outline" disabled={busy} onClick={() => answer('rejected')}>Decline</Button>
        </>
      );
    }
    if (pending) {
      return (
        <>
          <p className="flex min-h-11 items-center gap-1.5 pr-3 text-lg font-semibold"><Check size={20} aria-hidden="true" /> Request sent</p>
          <Button variant="outline" disabled={busy} onClick={withdraw}>Withdraw</Button>
        </>
      );
    }
    return <Button size="lg" onClick={() => ask(student)}>Request swap</Button>;
  };

  const facts = [
    accepted && `You’re swapping with ${them}.`,
    pending && `${incoming ? `${them} asked you` : `You asked ${them}`} ${timeAgo(latest.createdAt)}.`,
    latest?.status === 'rejected' && `${incoming ? 'You' : them} declined ${incoming ? 'their' : 'your'} last request.`,
    ...(isSelf ? ['This is how other students see you.'] : getMatchReasons(me, student, null, { skills: false }).map((r) => `${r}.`)),
  ].filter(Boolean);

  return (
    <div>
      <button type="button" onClick={() => (window.history.length > 2 ? navigate(-1) : navigate('/discover'))} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-base font-semibold text-muted hover:text-ink">
        <ArrowLeft size={20} aria-hidden="true" /> Back
      </button>

      <div className="mt-3 grid gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <header>
          <Avatar name={student.fullName} uid={student.uid} avatarId={student.avatar} size="2xl" />
          <h1 className="mt-4 text-[2.25rem] font-bold leading-[1.05] [overflow-wrap:anywhere] sm:text-[3rem]">{student.fullName}</h1>
          {student.headline && <p className="mt-2.5 text-xl leading-snug [overflow-wrap:anywhere]">{student.headline}</p>}
          <p className="mt-2.5 text-lg leading-snug text-muted">
            {shortCourse(student.course)}{student.year && <>, <span className="whitespace-nowrap">{student.year.split('(')[0].trim().replace('Year', 'year')}</span></>}
            {student.email && <span className="block">{collegeLabel(student.email)}</span>}
            {!student.isDemo && now - toMillis(student.lastActiveAt) < 24 * 3600000 && <span className="block">Active today</span>}
          </p>
          {rating && (
            <a href="#reviews" className="-ml-2 mt-1.5 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-lg hover:underline">
              <Star size={19} className="fill-ink" aria-hidden="true" /><span><strong className="font-bold">{rating.average.toFixed(1)}</strong> from {pluralize(rating.count, 'review')}</span>
            </a>
          )}
          {links.length > 0 && (
            <ul className="-ml-2 mt-1.5 flex flex-wrap">
              {links.map(([k, v]) => {
                const [label, Icon] = LINKS[k];
                return <li key={k}><a href={safeUrl(v)} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-base font-semibold hover:underline"><Icon size={18} aria-hidden="true" /> {label}</a></li>;
              })}
            </ul>
          )}
        </header>

        <section aria-label={isSelf ? 'Your slip' : `Swapping with ${them}`} className="lg:pt-2">
          <SwapSlip
            them={them}
            size="lg"
            max={isSelf ? 4 : 3}
            stacked={isSelf}
            get={isSelf ? student.skillsToLearn || [] : swap.get}
            give={isSelf ? student.skillsToTeach || [] : swap.give}
            getLabel={isSelf ? 'You want to learn' : undefined}
            giveLabel={isSelf ? 'You can teach' : undefined}
            getHint={isSelf ? 'Add something you want to learn' : `${them} doesn’t teach anything on your list yet`}
            giveHint={isSelf ? 'Add something you can teach' : 'You don’t teach anything on their list yet'}
            fill={accepted || (pending && incoming) ? 'solid' : 'soft'}
            joined={accepted}
          />
          {pending && incoming && latest.message && <p className="mt-4 text-lg leading-snug [overflow-wrap:anywhere]">“{latest.message}”</p>}
          {facts.length > 0 && <ul className="mt-4 space-y-1 text-lg leading-snug">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-2">{actions()}</div>
            <div className="-ml-3 flex items-center">
              {!isSelf && !student.isDemo && <SaveButton student={student} saved={saved} onToggle={toggleSave} />}
              <Button variant="ghost" onClick={share} aria-label="Share this profile" className="px-3"><Share2 size={19} aria-hidden="true" /> Share</Button>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-12 grid gap-x-16 gap-y-12 border-t border-line pt-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-12">
          <section>
            <Heading>About {isSelf ? 'you' : them}</Heading>
            <p className="mt-2 max-w-2xl whitespace-pre-line text-lg [overflow-wrap:anywhere]">{student.bio || <span className="text-muted">{isSelf ? 'You haven’t' : `${them} hasn’t`} written anything here yet.</span>}</p>
          </section>
          <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
            <SkillRows title="Can teach" skills={student.skillsToTeach || []} matched={lower(match.matchedTheyTeach)} note="You want to learn this" tone="text-get-text" levels={(s) => getSkillLevel(student, s)} empty="Nothing listed yet." />
            <SkillRows title="Wants to learn" skills={student.skillsToLearn || []} matched={lower(match.matchedICanTeach)} note="You teach this" tone="text-give-text" empty="Nothing listed yet." />
          </div>
          <Reviews reviews={reviews} rating={rating} />
        </div>

        <aside className="space-y-10">
          <FreeDays availability={student.availability} who={isSelf ? 'You haven’t' : `${them} hasn’t`} />

          {student.interests?.length > 0 && (
            <section>
              <Heading>Interests</Heading>
              <div className="mt-3 flex flex-wrap gap-2">
                {student.interests.map((i) => <SkillChip key={i} skill={i} highlight={sharedInterests.has(i.toLowerCase())} />)}
              </div>
              {sharedInterests.size > 0 && <p className="mt-3 text-base text-muted">The ones in bold are yours too.</p>}
            </section>
          )}

          {!student.isDemo && (
            <section>
              <Heading>So far</Heading>
              <dl className="mt-3 border-t border-line text-base">
                {[['Level', getLevelInfo(xp).name], ['XP', xp], joined && ['Joined', joined]].filter(Boolean).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5"><dt>{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>
                ))}
              </dl>
            </section>
          )}

          {badges.length > 0 && (
            <section>
              <Heading>Badges</Heading>
              <ul className="mt-3 space-y-3.5">
                {badges.map((b) => {
                  const Icon = getIcon(b.icon, Award);
                  return (
                    <li key={b.id} className="flex gap-3">
                      <Icon size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <p className="text-base leading-snug"><strong className="font-semibold">{b.name}</strong><span className="block text-muted">{b.description}</span></p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {dialog}
      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} initialRequestId={accepted ? latest.id : null} />
    </div>
  );
};

export default StudentProfilePage;
