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
import { t } from '../utils/settings';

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
    warnIfRefused(saved, t('Perubahan review ditolak. Drafnya masih ada.', 'The review change was refused. The draft is still here.'), {
      label: t('Buka', 'Open'),
      run: () => navigate(path),
    });
    toast(t('Review disimpan', 'Review saved'));
    onClose();
  };

  return (
    <Modal title="Edit review" onClose={close}>
      <form onSubmit={handleSubmit}>
        {restored && <p className="notice mt-3">{t('Perubahan kau yang belum disimpan dibuka semula.', 'Your unsaved changes were reopened.')}</p>}
        <p className="label">{t('Siapa', 'Who')}</p>
        <div className="flex flex-wrap gap-2">
          {choices.map((m) => (
            <button key={m.id} type="button" aria-pressed={member.id === m.id} onClick={() => change({ member: { id: m.id, name: m.name } })} className="btn">
              {m.name}
            </button>
          ))}
        </div>

        <p className="label">{t('Bintang', 'Stars')}</p>
        <div className="-ml-2">
          <StarInput label={t('Bintang', 'Stars')} value={rating} onChange={(stars) => change({ rating: stars })} />
        </div>

        <p className="label">{t('Bila', 'When')}</p>
        <VisitDay value={day} onChange={(next) => change({ day: next })} />

        <label htmlFor="review-feedback" className="label">
          {t(`Apa kata ${member.name}?`, `What did ${member.name} think?`)} <span className="font-normal text-muted">{t('Pilihan', 'Optional')}</span>
        </label>
        <textarea
          id="review-feedback"
          rows={3}
          maxLength={5000}
          value={feedback}
          onChange={(e) => change({ feedback: e.target.value })}
          className="field"
        />

        <button type="submit" className="btn btn-primary mt-4 w-full">{t('Simpan', 'Save')}</button>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={close} className="btn flex-1">{t('Batal', 'Cancel')}</button>
          <button
            type="button"
            onClick={() => {
              close();
              removeReview(review);
            }}
            className="btn flex-1 text-danger"
          >
            {t('Padam review', 'Delete review')}
          </button>
        </div>
      </form>
    </Modal>
  );
};
