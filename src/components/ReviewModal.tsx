import React, { useState } from 'react';
import { Review } from '../types';
import { StarInput } from './Rating';
import { Modal } from './Modal';
import { toast } from './Toast';
import { useOnline } from '../hooks/useOnline';
import { useRestaurants } from '../hooks/useRestaurants';
import { addFamilyMember } from '../services/familyMemberService';
import { addReview, updateReview } from '../services/reviewService';

interface ReviewModalProps {
  restaurantId: string;
  review: Review | null;
  onClose: () => void;
  onDelete: (review: Review) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({ restaurantId, review, onClose, onDelete }) => {
  const { members } = useRestaurants();
  const online = useOnline();
  // Nothing is preselected on a new review, so a quick tap cannot save a wrong one.
  const [member, setMember] = useState(review ? { id: review.memberId, name: review.memberName } : null);
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [feedback, setFeedback] = useState(review?.feedback ?? '');
  const [newName, setNewName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // A reviewer who was removed from the family still owns their old review.
  const choices = member && !members.some((m) => m.id === member.id) ? [...members, member] : members;

  const run = async (action: () => Promise<void>, failure: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      console.error(failure, err);
      setError(failure);
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = () =>
    run(async () => {
      const name = newName!.trim();
      const existing = members.find((m) => m.name.toLowerCase() === name.toLowerCase());
      setMember(existing ?? (await addFamilyMember(name)));
      setNewName(null);
    }, 'That name could not be added. Try again.');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!member || !rating) return;
    run(async () => {
      const data = {
        restaurantId,
        memberId: member.id,
        memberName: members.find((m) => m.id === member.id)?.name ?? member.name,
        rating,
        feedback: feedback.trim(),
      };
      if (review) await updateReview(review.id, data);
      else await addReview(data);
      toast('Review saved');
      onClose();
    }, 'The review could not be saved. Try again.');
  };

  const blocker = !online
    ? 'You’re offline'
    : !member
      ? 'Choose who is reviewing'
      : !rating
        ? 'Tap a star to rate'
        : '';

  return (
    <Modal title={review ? 'Edit review' : 'Add a review'} onClose={onClose} busy={busy}>
      <form onSubmit={handleSubmit}>
        <p className="label">Who is reviewing?</p>
        <div className="flex flex-wrap gap-2">
          {choices.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={member?.id === m.id}
              onClick={() => setMember(m)}
              className="btn"
            >
              {m.name}
            </button>
          ))}
          {newName === null && (
            <button type="button" onClick={() => setNewName('')} disabled={!online} className="btn text-brand">
              Someone else
            </button>
          )}
        </div>
        {newName !== null && (
          <div className="mt-2 flex gap-2">
            <input
              aria-label="New family member’s name"
              placeholder="Name"
              autoFocus
              maxLength={100}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                if (newName.trim() && !busy) handleAddMember();
              }}
              className="field"
            />
            <button type="button" onClick={handleAddMember} disabled={busy || !newName.trim()} className="btn">Add</button>
          </div>
        )}

        <p className="label">Rating</p>
        <StarInput value={rating} onChange={setRating} />

        <label htmlFor="review-feedback" className="label">
          What did you think? <span className="font-normal text-muted">Optional</span>
        </label>
        <textarea
          id="review-feedback"
          rows={3}
          maxLength={5000}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          className="field"
        />

        {error && <p role="alert" className="error mt-3">{error}</p>}

        <button type="submit" disabled={busy || Boolean(blocker)} className="btn btn-primary mt-4 w-full">
          {busy ? 'Saving…' : blocker || 'Save review'}
        </button>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn flex-1">Cancel</button>
          {review && (
            <button type="button" onClick={() => onDelete(review)} disabled={busy || !online} className="btn flex-1 text-danger">
              Delete review
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
};
