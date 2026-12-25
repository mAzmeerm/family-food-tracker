import React from 'react';
import { Star } from 'lucide-react';

const VALUES = [1, 2, 3, 4, 5];

export const Stars: React.FC<{ value: number }> = ({ value }) => (
  <span role="img" aria-label={`${value} of 5 stars`} className="inline-flex gap-0.5 text-brand">
    {VALUES.map((star) => (
      <Star key={star} className={`size-4 ${star <= value ? 'fill-current' : ''}`} aria-hidden="true" />
    ))}
  </span>
);

export const StarInput: React.FC<{ value: number; onChange: (rating: number) => void }> = ({ value, onChange }) => (
  <div role="group" aria-label="Rating" className="-ml-2 flex">
    {VALUES.map((star) => (
      <button
        key={star}
        type="button"
        onClick={() => onChange(star)}
        aria-label={star === 1 ? '1 star' : `${star} stars`}
        aria-pressed={value === star}
        className="grid size-13 place-items-center rounded-xl text-brand"
      >
        <Star className={`size-8 ${star <= value ? 'fill-current' : ''}`} aria-hidden="true" />
      </button>
    ))}
  </div>
);
