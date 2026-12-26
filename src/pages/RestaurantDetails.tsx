import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EllipsisVertical, Navigation, Plus } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { NotFound } from '../components/NotFound';
import { Score, usePlaceFacts } from '../components/PlaceRow';
import { RestaurantMap } from '../components/RestaurantMap';
import { ReviewCard } from '../components/ReviewCard';
import { ReviewModal } from '../components/ReviewModal';
import { useRestaurants } from '../hooks/useRestaurants';
import { Restaurant } from '../types';
import { getDirectionsUrl, photoUrl } from '../utils/helpers';
import { t } from '../utils/settings';

const PlaceMenu: React.FC<{ place: Restaurant }> = ({ place }) => {
  const { removePlace } = useRestaurants();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="relative">
      <button type="button" aria-label={t('Menu tempat', 'Place menu')} aria-expanded={open} onClick={() => setOpen(!open)} className="btn w-11 px-0">
        <EllipsisVertical className="size-5" aria-hidden="true" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-2 grid w-44 rounded-xl border border-hairline bg-surface p-1.5 shadow-lg shadow-black/20">
            <Link to={`/edit-restaurant/${place.id}`} className="flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-soft">
              {t('Edit tempat', 'Edit place')}
            </Link>
            <button
              type="button"
              onClick={() => {
                navigate('/', { replace: true });
                removePlace(place);
              }}
              className="min-h-11 rounded-lg px-3 text-left font-semibold text-danger hover:bg-soft"
            >
              {t('Padam tempat', 'Delete place')}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export const RestaurantDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { restaurants, reviews: allReviews } = useRestaurants();
  const facts = usePlaceFacts();
  const [params, setParams] = useSearchParams();
  const [editingId, setEditingId] = useState<string | null>(null);

  // Opened from a message about a refused edit.
  const reopen = params.get('review');
  useEffect(() => {
    if (reopen) setEditingId(reopen);
  }, [reopen]);

  const place = restaurants.find((r) => r.id === id);
  if (!place) return <NotFound />;

  const reviews = allReviews.filter((r) => r.restaurantId === id);
  const editing = reviews.find((r) => r.id === editingId);
  const [cover, ...morePhotos] = place.photos ?? [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col md:pt-8">
      <div className="flex-1">
        <div className={cover ? 'relative' : ''}>
          {cover && (
            <img
              src={photoUrl(cover, 1200)}
              alt={place.name}
              className="h-60 w-full bg-peach object-cover md:h-96 md:rounded-2xl"
            />
          )}
          <div className={`flex justify-between px-4 pt-4 ${cover ? 'absolute inset-x-0 top-0' : 'md:px-0'}`}>
            <BackButton />
            <PlaceMenu place={place} />
          </div>
        </div>

        <div className="px-4 py-4 md:px-0">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 text-3xl font-bold tracking-tight break-words">{place.name}</h1>
            {place.averageRating != null && (
              <p className="shrink-0 text-3xl"><Score value={place.averageRating} /></p>
            )}
          </div>
          <p className="mt-1.5 font-semibold">{[facts(place), place.fans].filter(Boolean).join(' · ')}</p>
          {place.address && <p className="mt-0.5 text-muted">{place.address}</p>}

          {reviews.length > 0 && (
            <>
              <h2 className="mt-6 text-xl font-bold">{t('Kata keluarga', 'What the family said')}</h2>
              <ul>
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} onEdit={(r) => setEditingId(r.id)} />
                ))}
              </ul>
            </>
          )}

          {morePhotos.length > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {morePhotos.map((photo, index) => (
                <img
                  key={photo}
                  src={photoUrl(photo, 640)}
                  alt={`${place.name}, ${t('gambar', 'photo')} ${index + 2}`}
                  loading="lazy"
                  decoding="async"
                  className="aspect-4/3 w-full rounded-xl bg-peach object-cover"
                />
              ))}
            </div>
          )}

          <RestaurantMap restaurants={[place]} className="mt-6 h-56 rounded-2xl" />
        </div>
      </div>

      <div className="action-bar">
        <a href={getDirectionsUrl(place.latitude, place.longitude)} target="_blank" rel="noopener noreferrer" className="btn flex-1">
          <Navigation className="size-5 text-brand" aria-hidden="true" />
          {t('Arah', 'Directions')}
        </a>
        <Link to={`/restaurant/${place.id}/record`} state={{ fromPlace: true }} className="btn btn-primary flex-1">
          <Plus className="size-5" aria-hidden="true" />
          {t('Rekod', 'Record')}
        </Link>
      </div>

      {editing && (
        <ReviewModal
          key={editing.id}
          review={editing}
          onClose={() => {
            setEditingId(null);
            if (reopen) setParams({}, { replace: true });
          }}
        />
      )}
    </div>
  );
};
