import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Utensils } from 'lucide-react';
import { useRestaurants } from '../hooks/useRestaurants';
import { Restaurant } from '../types';
import { distanceKm, formatDistance, isWanted, photoUrl, timeAgo } from '../utils/helpers';
import { t } from '../utils/settings';

export const Score: React.FC<{ value: number }> = ({ value }) => (
  <span className="inline-flex items-center gap-1 font-bold">
    {value.toFixed(1)}
    <Star className="size-[0.85em] fill-brand text-brand" aria-label={t('bintang', 'stars')} />
  </span>
);

/** "1.4 km · 3 minggu lepas" */
export const usePlaceFacts = () => {
  const { here } = useRestaurants();
  return (place: Restaurant) =>
    [
      here && Number.isFinite(place.latitude) && formatDistance(distanceKm(here, place)),
      place.lastVisit ? timeAgo(place.lastVisit) : isWanted(place) ? t('belum pernah pergi', 'not visited yet') : t('belum ada review', 'no reviews yet'),
    ].filter(Boolean).join(' · ');
};

interface PlaceRowProps {
  place: Restaurant;
  to?: string;
  /** Replaces the usual facts, for example with why it was suggested. */
  reason?: string;
  /** Turns the row into a button that selects the place instead of opening it. */
  onSelect?: () => void;
}

export const PlaceRow: React.FC<PlaceRowProps> = ({ place, to = `/restaurant/${place.id}`, reason, onSelect }) => {
  const facts = usePlaceFacts();
  const photo = place.photos?.[0];
  const className =
    'group grid w-full grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl py-2.5 text-left hover:bg-soft';

  const content = (
    <>
      <span className="relative grid size-16 place-items-center overflow-hidden rounded-xl bg-peach text-on-peach">
        <Utensils className="size-6" aria-hidden="true" />
        {photo && (
          <img
            src={photoUrl(photo, 200)}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
        )}
      </span>
      <span className="min-w-0">
        <span className="line-clamp-2 leading-snug font-bold">{place.name}</span>
        <span className="block text-sm text-muted">{reason ?? facts(place)}</span>
        {!reason && (place.fans || place.address) && (
          <span className="block truncate text-sm text-muted">{place.fans || place.address}</span>
        )}
      </span>
      {place.averageRating != null ? (
        <Score value={place.averageRating} />
      ) : (
        isWanted(place) && !reason && <span className="text-sm font-semibold text-brand">{t('Nak cuba', 'To try')}</span>
      )}
    </>
  );

  return onSelect ? (
    <button type="button" onClick={onSelect} className={className}>{content}</button>
  ) : (
    <Link to={to} className={className}>{content}</Link>
  );
};
