import React, { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../common/Button';
import { Alert, Choice, StarInput } from '../ui/primitives';
import { REVIEW_TAGS, submitReview } from '../../services/reviewService';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { otherParticipantName } from '../../utils/sessions';
import { dayAndTime, firstName } from '../../utils/format';
import { celebrate } from '../../utils/celebrate';

const ReviewModal = ({ open, onClose, session }) => {
  const { uid, me } = useAppData();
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
  const them = firstName(otherParticipantName(session, uid));

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      await submitReview({ session, me: { uid, fullName: me?.fullName }, rating, comment, tags });
      celebrate();
      toast.celebrate('Review posted', { description: `It’s on ${them}’s profile now. You earned 25 XP.` });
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
      title={`How was ${session.skill} with ${them}?`}
      subtitle={dayAndTime(session.scheduledAt)}
      footer={(
        <>
          <Button variant="outline" onClick={onClose}>Later</Button>
          <Button onClick={submit} loading={saving} disabled={!rating}>Post review</Button>
        </>
      )}
    >
      <StarInput value={rating} onChange={setRating} />

      <fieldset className="mt-6">
        <legend className="field-label">What stood out?</legend>
        <div className="flex flex-wrap gap-2">
          {REVIEW_TAGS.map((tag) => {
            const on = tags.includes(tag);
            return <Choice key={tag} on={on} onClick={() => setTags(on ? tags.filter((t) => t !== tag) : [...tags, tag].slice(0, 5))}>{tag}</Choice>;
          })}
        </div>
      </fieldset>

      <div className="mt-6">
        <label htmlFor="review-comment" className="field-label">Add a comment</label>
        <textarea id="review-comment" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={`What did ${them} do well?`} className="field resize-none" />
        <p className="mt-1.5 text-[15px] text-muted">Everyone on Skill Swap can read this.</p>
      </div>

      {error && <Alert tone="bad" className="mt-4">{error}</Alert>}
    </Modal>
  );
};

export default ReviewModal;
