import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import Avatar from '../ui/Avatar';
import SwapSlip, { SlipSkeleton } from './SwapSlip';
import { firstName, joinWords, shortCourse, toMillis } from '../../utils/format';

const listDays = (days) => joinWords(days.map((d) => d.slice(0, 3)));
const activeToday = (student) => Date.now() - toMillis(student.lastActiveAt) < 24 * 3600000;

/**
 * One student as a possible swap: who they are, the slip, when you're both
 * free, and what you can do about it. Expects the match details that
 * `advancedFilterStudents` and `calculateMatchScore` add.
 */
const MatchRow = ({ student, sharedDays = [], href, action, otherCollege = '', joined = false, heading: Heading = 'h3' }) => {
  const them = firstName(student.fullName);
  const days = student.availability?.days || [];
  const name = (
    <span className="block text-xl font-bold leading-tight [overflow-wrap:anywhere]">{student.fullName}</span>
  );
  return (
    <article className={`match-row border-b border-line py-6 ${action ? '' : 'match-row-plain'}`}>
      <div className="flex items-start gap-3 [grid-area:who]">
        <Avatar name={student.fullName} uid={student.uid} avatarId={student.avatar} size="md" />
        <div className="min-w-0">
          <Heading>
            {href ? <Link to={href} className="-my-2.5 inline-block py-2.5 hover:underline hover:decoration-2 hover:underline-offset-4">{name}</Link> : name}
          </Heading>
          <p className="mt-0.5 text-base leading-snug text-muted">
            {shortCourse(student.course)}
            <span className="block">{[String(student.year || '').split('(')[0].trim().replace('Year', 'year'), otherCollege].filter(Boolean).join(', ')}</span>
          </p>
          {student.rating !== undefined && <p className="mt-1 flex items-center gap-1.5 text-base leading-snug text-muted">
            {student.rating?.count ? (
              <>
                <Star size={16} className="shrink-0 fill-ink text-ink" aria-hidden="true" />
                <span><span className="font-semibold text-ink">{Number(student.rating.average).toFixed(1)}</span> from {student.rating.count} {student.rating.count === 1 ? 'review' : 'reviews'}</span>
              </>
            ) : 'No reviews yet'}
          </p>}
        </div>
      </div>

      <SwapSlip
        className="[grid-area:slip]"
        them={them}
        get={student.matchedTheyTeach || []}
        give={student.matchedICanTeach || []}
        getHint={student.skillsToTeach?.length ? `Teaches ${joinWords(student.skillsToTeach, 3)}` : 'Hasn’t said what they teach yet'}
        giveHint={student.skillsToLearn?.length ? `Wants to learn ${joinWords(student.skillsToLearn, 3)}` : 'Hasn’t said what they want to learn yet'}
        joined={joined}
        fill={joined ? 'solid' : 'soft'}
      />

      <p className="self-center text-base text-muted [grid-area:days]">
        {sharedDays.length > 0
          ? <>You’re both free on <span className="font-semibold text-ink">{listDays(sharedDays)}</span></>
          : days.length > 0 ? `Free on ${listDays(days)}` : 'No free days listed'}
        {activeToday(student) && '. Active today'}
      </p>

      {action && <div className="match-act">{action}</div>}
    </article>
  );
};

export const MatchRowSkeleton = () => (
  <div className="match-row border-b border-line py-6" aria-hidden="true">
    <div className="flex items-start gap-3 [grid-area:who]">
      <span className="skeleton h-11 w-11 shrink-0 rounded-full" />
      <span className="w-full space-y-2 pt-1">
        <span className="skeleton block h-5 w-3/4" />
        <span className="skeleton block h-4 w-1/2" />
      </span>
    </div>
    <SlipSkeleton className="[grid-area:slip]" />
    <span className="skeleton h-4 w-40 self-center [grid-area:days]" />
    <span className="skeleton h-11 w-full min-w-32 rounded-lg [grid-area:act]" />
  </div>
);

export default MatchRow;
