import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import MatchRow, { MatchRowSkeleton } from '../swap/MatchRow';
import SwapAction from '../features/SwapAction';
import { useAppData } from '../../context/AppDataContext';
import { advancedFilterStudents, getSharedDays } from '../../utils/matching';

/** The three best people you haven't asked yet. */
const People = ({ onRequest }) => {
  const { peers, me, ratings, xpByUid, ready, requests, uid } = useAppData();
  const picks = useMemo(() => {
    if (!me) return [];
    const connected = new Set(
      requests
        .filter((r) => r.status === 'pending' || r.status === 'accepted')
        .map((r) => (r.senderId === uid ? r.receiverId : r.senderId))
    );
    return advancedFilterStudents(peers.filter((p) => !connected.has(p.uid)), { currentUserProfile: me, ratings, xpByUid, sortBy: 'affinity' })
      .filter((s) => s.matchScore > 0 && (s.matchedTheyTeach?.length || s.matchedICanTeach?.length))
      .slice(0, 3);
  }, [peers, me, ratings, xpByUid, requests, uid]);

  if (!ready.students) {
    return <div className="match-list border-t border-line" aria-busy="true"><MatchRowSkeleton /><MatchRowSkeleton /></div>;
  }
  if (!picks.length) {
    return (
      <p className="border-y border-line py-6 text-lg text-muted">
        You’ve already asked everyone who fits. <Link to="/profile?tab=skills" className="text-link">Add another skill</Link> to see more people.
      </p>
    );
  }
  return (
    <div className="match-list border-t border-line">
      {picks.map((s) => (
        <MatchRow
          key={s.uid}
          student={s}
          href={`/student/${s.uid}`}
          sharedDays={getSharedDays(me, s)}
          action={<SwapAction student={s} onRequest={onRequest} />}
        />
      ))}
    </div>
  );
};

export default People;
