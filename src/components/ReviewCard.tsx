import React from 'react';
import { Review } from '../types';
import { Stars } from './Rating';
import { formatDate } from '../utils/helpers';
import { t } from '../utils/settings';

export const ReviewCard: React.FC<{ review: Review; onEdit: (review: Review) => void }> = ({ review, onEdit }) => {
  const name = review.memberName || t('Keluarga', 'Family');

  return (
    <li className="border-b border-hairline py-4">
      <div className="flex items-center gap-3">
        <span className="avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold">{name}</h3>
          <Stars value={review.rating} />
        </div>
        <button type="button" onClick={() => onEdit(review)} aria-label={t(`Edit review ${name}`, `Edit ${name}’s review`)} className="btn">Edit</button>
      </div>
      {review.feedback && <p className="mt-2 max-w-prose whitespace-pre-line break-words">{review.feedback}</p>}
      <p className="mt-1 text-sm text-muted">{formatDate(review.visitedAt ?? review.createdAt)}</p>
    </li>
  );
};
