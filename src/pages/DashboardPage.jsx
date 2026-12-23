import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import ScheduleSessionModal from '../components/features/ScheduleSessionModal';
import ReviewModal from '../components/features/ReviewModal';
import StudyPlannerModal from '../components/features/StudyPlannerModal';
import StudyCirclesModal from '../components/features/StudyCirclesModal';
import { useSwapRequest } from '../components/features/useSwapRequest';
import { Lately, NextSession, Notice, SoFar, StudyTools, Wanted, YourSkills } from '../components/home/Aside';
import FillYourSlip from '../components/home/FillYourSlip';
import People from '../components/home/People';
import Waiting from '../components/home/Waiting';
import { SlipSkeleton } from '../components/swap/SwapSlip';
import { useAppData } from '../context/AppDataContext';
import { dayAndTime, firstName, inSentence, joinWords, pluralize } from '../utils/format';
import { otherParticipantName } from '../utils/sessions';
import { usePageTitle } from '../hooks/usePageTitle';

/** The one line under "Hey": what matters most right now, by name. */
const useSummary = (isNew) => {
  const { pendingIncoming, sessionGroups, unreadConversations, nextSession, uid, ready } = useAppData();
  if (!ready.requests || !ready.sessions) return '';
  if (pendingIncoming.length) {
    const names = joinWords(pendingIncoming.map((r) => firstName(r.senderName)), 2);
    return `${names} asked to swap with you.`;
  }
  if (sessionGroups.needsResponse.length) {
    return `${firstName(otherParticipantName(sessionGroups.needsResponse[0], uid))} suggested a time to meet.`;
  }
  if (unreadConversations.length) return `You have ${pluralize(unreadConversations.length, 'unread chat')}.`;
  if (nextSession) return `You’re meeting ${firstName(otherParticipantName(nextSession, uid))} ${inSentence(dayAndTime(nextSession.scheduledAt))}.`;
  return isNew ? 'Welcome to Skill Swap.' : 'Nothing to answer right now.';
};

const Loading = () => (
  <div className="order-2" role="status">
    <span className="sr-only">Loading your swaps</span>
    <span className="skeleton block h-8 w-56" />
    <div className="mt-4 space-y-4 border-t border-line py-6">
      <span className="skeleton block h-6 w-44" />
      <SlipSkeleton />
    </div>
  </div>
);

const DashboardPage = () => {
  usePageTitle('Home');
  const { acceptedSwaps, me, ready } = useAppData();
  // The page is laid out from all three, so it appears in one go once they're in.
  const loaded = ready.requests && ready.sessions && ready.students;
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [circlesOpen, setCirclesOpen] = useState(false);
  const [reviewSession, setReviewSession] = useState(null);
  const { ask, dialog } = useSwapRequest();
  const hasBothSides = Boolean(me?.skillsToTeach?.length && me?.skillsToLearn?.length);
  const summary = useSummary(!hasBothSides);
  const canSchedule = acceptedSwaps.length > 0;

  return (
    <div>
      <h1 className="text-[2.75rem] font-bold leading-none [overflow-wrap:anywhere] sm:text-[4rem]">Hey {firstName(me?.fullName)}</h1>
      <p className="mt-3 min-h-7 text-xl text-muted">{summary}</p>

      {/* On phones the two columns fold into one, in the order set here. */}
      <div className="mt-9 flex flex-col gap-12 lg:mt-11 lg:grid lg:grid-cols-[minmax(0,1fr)_20.5rem] lg:gap-14 xl:gap-20">
        <div className="contents lg:block lg:space-y-14">
          {!hasBothSides && <div className="order-1"><FillYourSlip /></div>}
          {hasBothSides && !loaded && <Loading />}
          {loaded && <Waiting onReview={setReviewSession} className="order-2" />}
          {loaded && hasBothSides && (
            <section aria-labelledby="people" className="order-4">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6">
                <h2 id="people" tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">People you could swap with</h2>
                <Link to="/discover" className="text-link inline-flex min-h-11 items-center">See everyone</Link>
              </div>
              <People onRequest={ask} />
            </section>
          )}
          {loaded && <div className="order-9 empty:hidden"><Wanted /></div>}
        </div>

        {loaded && (
          <div className="contents lg:block lg:space-y-12">
            <div className="order-3"><NextSession onSchedule={() => setScheduleOpen(true)} canSchedule={canSchedule} /></div>
            <div className="order-5 empty:hidden"><Notice /></div>
            {hasBothSides && <div className="order-6"><YourSkills /></div>}
            <div className="order-7"><StudyTools onPlanner={() => setPlannerOpen(true)} onCircles={() => setCirclesOpen(true)} /></div>
            <div className="order-8"><SoFar /></div>
            <div className="order-10 empty:hidden"><Lately /></div>
          </div>
        )}
      </div>

      {dialog}
      <ScheduleSessionModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
      <ReviewModal open={Boolean(reviewSession)} session={reviewSession} onClose={() => setReviewSession(null)} />
      <StudyPlannerModal isOpen={plannerOpen} onClose={() => setPlannerOpen(false)} />
      <StudyCirclesModal isOpen={circlesOpen} onClose={() => setCirclesOpen(false)} />
    </div>
  );
};

export default DashboardPage;
