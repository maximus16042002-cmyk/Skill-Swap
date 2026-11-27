import React, { useEffect, useState } from 'react';
import { Star, Check } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import Avatar from '../ui/Avatar';
import { StarInput } from '../ui/primitives';
import { REVIEW_TAGS, submitReview } from '../../services/reviewService';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { otherParticipantId, otherParticipantName } from '../../utils/sessions';
import { firstName, formatDateTime } from '../../utils/format';
import { celebrate } from '../../utils/celebrate';

const ReviewModal = ({ open, onClose, session }) => {
  const { uid, me, students } = useAppData();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState([]);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setRating(0);
      setTags([]);
      setComment('');
      setError('');
    }
  }, [open]);

  if (!session) return null;
  const partnerId = otherParticipantId(session, uid);
  const partnerName = otherParticipantName(session, uid);
  const partner = students.find((s) => s.uid === partnerId);

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      await submitReview({ session, me: { uid, fullName: me?.fullName }, rating, comment, tags });
      celebrate();
      toast.celebrate('Review posted · +25 XP', { description: `Thanks for helping ${firstName(partnerName)} build their reputation.` });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="How was your session?"
      subtitle={`${session.skill} · ${formatDateTime(session.scheduledAt)}`}
      icon={Star}
      footer={(
        <>
          <Button variant="outline" onClick={onClose}>Later</Button>
          <Button variant="gold" onClick={submit} loading={saving} disabled={!rating}>Post review</Button>
        </>
      )}
    >
      <div className="flex flex-col items-center gap-2 pb-2">
        <Avatar name={partnerName} uid={partnerId} avatarId={partner?.avatar} size="xl" />
        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Rate {partnerName}</p>
        <StarInput value={rating} onChange={setRating} />
      </div>

      <div className="mt-4">
        <p className="field-label">What stood out?</p>
        <div className="flex flex-wrap gap-1.5">
          {REVIEW_TAGS.map((tag) => {
            const on = tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => setTags(on ? tags.filter((t) => t !== tag) : [...tags, tag].slice(0, 5))}
                className={`chip ${on ? 'border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}
              >
                {on && <Check size={12} />} {tag}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="review-comment" className="field-label">Comment (public)</label>
        <textarea id="review-comment" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you learn? Would you recommend them?" className="field resize-none" />
      </div>

      {error && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">{error}</p>}
    </Modal>
  );
};

export default ReviewModal;
