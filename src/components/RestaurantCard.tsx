import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Utensils } from 'lucide-react';
import { Restaurant } from '../types';
import { photoUrl } from '../utils/helpers';

export const Score: React.FC<{ value?: number | null }> = ({ value }) =>
  value == null ? (
    <>Not rated</>
  ) : (
    <span className="inline-flex items-center gap-1">
      {value.toFixed(1)}
      <Star className="size-[0.85em] fill-brand text-brand" aria-label="stars" />
    </span>
  );

export const RestaurantCard: React.FC<{ restaurant: Restaurant }> = ({ restaurant }) => {
  const photo = restaurant.photos?.[0];
  const reviews = restaurant.reviewCount || 0;

  return (
    <Link to={`/restaurant/${restaurant.id}`} className="group block rounded-2xl">
      <div className="relative grid h-48 place-items-center overflow-hidden rounded-2xl bg-peach text-[#8c2a03]">
        <Utensils className="size-9" aria-hidden="true" />
        {photo && (
          <img
            src={photoUrl(photo, 800)}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
        )}
        <span className="absolute right-2.5 bottom-2.5 rounded-lg bg-white px-2.5 py-0.5 text-lg font-bold text-ink">
          <Score value={restaurant.averageRating} />
        </span>
      </div>
      <h2 className="mt-2.5 text-lg leading-snug font-bold group-hover:underline">{restaurant.name}</h2>
      <p className="line-clamp-2 text-sm text-muted">
        {[restaurant.address, reviews > 0 && `${reviews} ${reviews === 1 ? 'review' : 'reviews'}`].filter(Boolean).join(' · ')}
      </p>
    </Link>
  );
};
