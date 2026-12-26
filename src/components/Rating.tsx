import React from 'react';
import { Star } from 'lucide-react';
import { t } from '../utils/settings';

const VALUES = [1, 2, 3, 4, 5];

export const Stars: React.FC<{ value: number }> = ({ value }) => (
  <span role="img" aria-label={t(`${value} daripada 5 bintang`, `${value} out of 5 stars`)} className="inline-flex gap-0.5 text-brand">
    {VALUES.map((star) => (
      <Star key={star} className={`size-4 ${star <= value ? 'fill-current' : ''}`} aria-hidden="true" />
    ))}
  </span>
);

export const StarInput: React.FC<{ label: string; value: number; onChange: (rating: number) => void }> = ({ label, value, onChange }) => (
  <div role="group" aria-label={label} className="flex shrink-0">
    {VALUES.map((star) => (
      <button
        key={star}
        type="button"
        onClick={() => onChange(star)}
        aria-label={t(`${star} bintang`, star === 1 ? '1 star' : `${star} stars`)}
        aria-pressed={value === star}
        className="grid h-13 w-11 place-items-center rounded-xl text-brand"
      >
        <Star className={`size-7 ${star <= value ? 'fill-current' : ''}`} aria-hidden="true" />
      </button>
    ))}
  </div>
);
