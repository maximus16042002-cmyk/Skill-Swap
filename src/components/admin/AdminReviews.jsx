import React, { useState } from 'react';
import Avatar from '../ui/Avatar';
import Button from '../common/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import SearchBox from '../ui/SearchBox';
import { EmptyState, StarRating } from '../ui/primitives';
import { useToast } from '../../context/ToastContext';
import { adminDeleteReview } from '../../services/adminService';
import { timeAgo, toMillis } from '../../utils/format';

const AdminReviews = ({ data: { reviews, students }, live, onRemoved }) => {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [asking, setAsking] = useState(false);
  const [review, setReview] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!live) return <EmptyState title="Only for admin accounts" description="This demo can’t read or remove reviews. Sign in with an account on the admin list." />;

  const avatars = new Map(students.map((s) => [s.uid, s.avatar]));
  const q = query.trim().toLowerCase();
  const list = reviews
    .filter((r) => [r.reviewerName, r.revieweeName, r.comment, r.skill].join(' ').toLowerCase().includes(q))
    .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

  const remove = async () => {
    setBusy(true);
    try {
      await adminDeleteReview(review.id);
      onRemoved(review.id);
      setAsking(false);
      toast.success('Review removed');
    } catch (err) {
      toast.error('Couldn’t remove that review', { description: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-4 text-lg text-muted">Remove abusive reviews. Low ratings are fine to leave.</p>
      <SearchBox label="Search reviews" value={query} onChange={setQuery} placeholder="Name, skill or words in the review" className="sm:max-w-md" />
      {list.length === 0 ? (
        <EmptyState title={reviews.length ? 'Nothing matches that' : 'No reviews yet'} />
      ) : (
        <ul className="mt-6 border-t border-line">
          {list.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start gap-x-4 gap-y-3 border-b border-line py-5">
              <Avatar name={r.reviewerName} uid={r.reviewerId} avatarId={avatars.get(r.reviewerId)} size="md" />
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-lg leading-snug [overflow-wrap:anywhere]"><span className="font-bold">{r.reviewerName}</span> reviewed <span className="font-bold">{r.revieweeName}</span></p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-base text-muted"><StarRating value={r.rating} size={17} /> {r.skill}, {timeAgo(r.createdAt)}</p>
                {r.comment && <p className="mt-2 max-w-[65ch] text-lg [overflow-wrap:anywhere]">“{r.comment}”</p>}
              </div>
              <Button variant="danger" onClick={() => { setReview(r); setAsking(true); }} aria-label={`Remove ${r.reviewerName}’s review of ${r.revieweeName}`}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={asking} title="Remove this review?" action="Remove review" busy={busy} onConfirm={remove} onClose={() => setAsking(false)}>
        {review && <p>{review.reviewerName}’s review of {review.revieweeName} is deleted for everyone. You can’t get it back.</p>}
      </ConfirmDialog>
    </div>
  );
};

export default AdminReviews;
