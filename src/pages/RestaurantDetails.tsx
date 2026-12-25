import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NotFound } from '../components/NotFound';
import { Score } from '../components/RestaurantCard';
import { RestaurantMap } from '../components/RestaurantMap';
import { ReviewCard } from '../components/ReviewCard';
import { ReviewModal } from '../components/ReviewModal';
import { toast } from '../components/Toast';
import { useOnline } from '../hooks/useOnline';
import { useRestaurants } from '../hooks/useRestaurants';
import { deleteRestaurant } from '../services/restaurantService';
import { deleteReview } from '../services/reviewService';
import { Review } from '../types';
import { getGoogleMapsUrl, photoUrl } from '../utils/helpers';

type Dialog = { kind: 'review'; review: Review | null } | { kind: 'delete-review'; review: Review } | { kind: 'delete-place' };

export const RestaurantDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const online = useOnline();
  const { restaurants, reviews: allReviews } = useRestaurants();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const closeDialog = () => setDialog(null);

  const restaurant = restaurants.find((r) => r.id === id);
  if (!restaurant) return <NotFound />;

  const reviews = allReviews.filter((r) => r.restaurantId === id);
  const [cover, ...morePhotos] = restaurant.photos ?? [];

  return (
    <div className="mx-auto w-full max-w-3xl md:px-4 md:py-8">
      {cover && (
        <img
          src={photoUrl(cover, 1200)}
          alt={restaurant.name}
          className="h-60 w-full bg-peach object-cover md:h-96 md:rounded-2xl"
        />
      )}
      <div className="px-4 py-4 md:px-0">
        <Link to="/" className="btn mb-4 pl-2.5">
          <ChevronLeft className="size-5" aria-hidden="true" />
          All places
        </Link>

        <div className="flex items-start justify-between gap-4">
          <h1 className="min-w-0 text-3xl font-bold tracking-tight break-words">{restaurant.name}</h1>
          {restaurant.averageRating != null && (
            <p className="shrink-0 text-3xl font-bold"><Score value={restaurant.averageRating} /></p>
          )}
        </div>
        {restaurant.address && <p className="mt-1.5 text-muted">{restaurant.address}</p>}

        <button
          type="button"
          onClick={() => setDialog({ kind: 'review', review: null })}
          disabled={!online}
          className="btn btn-primary mt-4 w-full"
        >
          {reviews.length ? 'Add a review' : 'Add the first review'}
        </button>

        {reviews.length > 0 && (
          <>
            <h2 className="sr-only">Family reviews</h2>
            <ul className="mt-2">
              {reviews.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  canEdit={online}
                  onEdit={(r) => setDialog({ kind: 'review', review: r })}
                />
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
                alt={`${restaurant.name}, photo ${index + 2}`}
                loading="lazy"
                decoding="async"
                className="aspect-4/3 w-full rounded-xl bg-peach object-cover"
              />
            ))}
          </div>
        )}

        <RestaurantMap restaurants={[restaurant]} className="mt-6 h-56 rounded-2xl" />
        <a
          href={getGoogleMapsUrl(restaurant.latitude, restaurant.longitude)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn mt-2.5 w-full"
        >
          Open exact spot in Google Maps
        </a>

        <div className="mt-2.5 flex gap-2.5">
          <Link to={`/edit-restaurant/${restaurant.id}`} className="btn flex-1">Edit place</Link>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'delete-place' })}
            disabled={!online}
            className="btn flex-1 text-danger"
          >
            Delete place
          </button>
        </div>
      </div>

      {dialog?.kind === 'review' && (
        <ReviewModal
          restaurantId={restaurant.id}
          review={dialog.review}
          onClose={closeDialog}
          onDelete={(review) => setDialog({ kind: 'delete-review', review })}
        />
      )}
      {dialog?.kind === 'delete-review' && (
        <ConfirmDialog
          title="Delete this review?"
          message={`The review by ${dialog.review.memberName || 'this person'} will be gone for good.`}
          confirmText="Delete review"
          onConfirm={async () => {
            await deleteReview(dialog.review.id);
            closeDialog();
            toast('Review deleted');
          }}
          onCancel={closeDialog}
        />
      )}
      {dialog?.kind === 'delete-place' && (
        <ConfirmDialog
          title="Delete this place?"
          message={`${restaurant.name} and its ${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'} will be gone for good.`}
          confirmText="Delete place"
          onConfirm={async () => {
            await deleteRestaurant(restaurant.id);
            navigate('/', { replace: true });
            toast('Place deleted');
          }}
          onCancel={closeDialog}
        />
      )}
    </div>
  );
};
