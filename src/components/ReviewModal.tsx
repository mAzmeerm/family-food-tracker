import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Review } from '../types';
import { StarInput } from './Rating';
import { Modal } from './Modal';
import { toast, warnIfRefused } from './Toast';
import { VisitDay } from './VisitDay';
import { useDraft } from '../hooks/useDraft';
import { useRestaurants } from '../hooks/useRestaurants';
import { updateReview } from '../services/reviewService';
import { keepUntilSaved } from '../utils/drafts';
import { fromDayInput, toDayInput, toMillis, visitMillis } from '../utils/helpers';

interface ReviewModalProps {
  review: Review;
  onClose: () => void;
}

/** Edits one review. New ones are added for the whole family in RecordVisit. */
export const ReviewModal: React.FC<ReviewModalProps> = ({ review, onClose }) => {
  const { members, removeReview } = useRestaurants();
  const originalDay = toDayInput(new Date(visitMillis(review)));
  const navigate = useNavigate();
  const draftKey = `review:${review.id}`;
  const { value, change, discard, restored } = useDraft(draftKey, {
    member: { id: review.memberId, name: review.memberName },
    rating: review.rating,
    feedback: review.feedback,
    day: originalDay,
  });
  const { member, rating, feedback, day } = value;

  const close = () => {
    discard();
    onClose();
  };

  // A reviewer who was removed from the family still owns their old review.
  const choices = members.some((m) => m.id === member.id) ? members : [...members, member];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = updateReview(review.id, {
      member: members.find((m) => m.id === member.id) ?? member,
      rating,
      feedback,
      visitedAt: day === originalDay ? undefined : fromDayInput(day),
    });
    const path = `/restaurant/${review.restaurantId}?review=${review.id}`;
    discard();
    keepUntilSaved({ docId: review.id, draftKey, value, path, before: toMillis(review.updatedAt) }, saved);
    warnIfRefused(saved, 'Perubahan review ditolak. Drafnya masih ada.', {
      label: 'Buka',
      run: () => navigate(path),
    });
    toast('Review disimpan');
    onClose();
  };

  return (
    <Modal title="Edit review" onClose={close}>
      <form onSubmit={handleSubmit}>
        {restored && <p className="notice mt-3">Perubahan kau yang belum disimpan dibuka semula.</p>}
        <p className="label">Siapa</p>
        <div className="flex flex-wrap gap-2">
          {choices.map((m) => (
            <button key={m.id} type="button" aria-pressed={member.id === m.id} onClick={() => change({ member: { id: m.id, name: m.name } })} className="btn">
              {m.name}
            </button>
          ))}
        </div>

        <p className="label">Bintang</p>
        <div className="-ml-2">
          <StarInput label="Bintang" value={rating} onChange={(stars) => change({ rating: stars })} />
        </div>

        <p className="label">Bila</p>
        <VisitDay value={day} onChange={(next) => change({ day: next })} />

        <label htmlFor="review-feedback" className="label">
          Apa kata {member.name}? <span className="font-normal text-muted">Pilihan</span>
        </label>
        <textarea
          id="review-feedback"
          rows={3}
          maxLength={5000}
          value={feedback}
          onChange={(e) => change({ feedback: e.target.value })}
          className="field"
        />

        <button type="submit" className="btn btn-primary mt-4 w-full">Simpan</button>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={close} className="btn flex-1">Batal</button>
          <button
            type="button"
            onClick={() => {
              close();
              removeReview(review);
            }}
            className="btn flex-1 text-danger"
          >
            Padam review
          </button>
        </div>
      </form>
    </Modal>
  );
};
