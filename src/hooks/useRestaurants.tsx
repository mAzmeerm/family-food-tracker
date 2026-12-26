import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, warnIfRefused } from '../components/Toast';
import { subscribeToFamilyMembers } from '../services/familyMemberService';
import { deleteRestaurant, subscribeToRestaurants } from '../services/restaurantService';
import { deleteReview, subscribeToReviews } from '../services/reviewService';
import { FamilyMember, LocationCoordinates, Restaurant, Review } from '../types';
import { readSentKeys, settleSent } from '../utils/drafts';
import { calculateAverageRating, describeFans, latestByMember, toMillis, visitMillis } from '../utils/helpers';
import { useGeolocation } from './useGeolocation';
import { t } from '../utils/settings';

const UNDO_MS = 8000;

interface RestaurantsContextType {
  restaurants: Restaurant[];
  reviews: Review[];
  members: FamilyMember[];
  loading: boolean;
  error: 'denied' | 'unreachable' | null;
  retry: () => void;
  /** Something saved here has not reached the server yet. */
  pending: boolean;
  /** Where the phone is, once someone has allowed it. */
  here: LocationCoordinates | null;
  locating: boolean;
  locationError: string | null;
  locate: () => void;
  removePlace: (place: Restaurant) => void;
  removeReview: (review: Review) => void;
}

const RestaurantsContext = createContext<RestaurantsContextType | undefined>(undefined);

/** One live copy of the data for every page. Firestore also keeps it on the device. */
export const RestaurantsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [places, setPlaces] = useState<Restaurant[] | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [unsynced, setUnsynced] = useState({ places: false, reviews: false, members: false });
  // True once a list came from the server, not only from this device.
  const [confirmed, setConfirmed] = useState({ places: false, reviews: false });
  const [sentBefore] = useState(readSentKeys);
  const navigate = useNavigate();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<RestaurantsContextType['error']>(null);
  const [attempt, setAttempt] = useState(0);
  const { coordinates: here, loading: locating, error: locationError, getCurrentLocation } = useGeolocation();
  const removals = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    setError(null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handleError = (err: { code: string }) => {
      console.error('Could not load the food journal:', err);
      setError(err.code === 'permission-denied' ? 'denied' : 'unreachable');
    };
    const track = (list: keyof typeof unsynced, hasPendingWrites: boolean) =>
      setUnsynced((current) => (current[list] === hasPendingWrites ? current : { ...current, [list]: hasPendingWrites }));

    const stopPlaces = subscribeToRestaurants((data, { fromCache, hasPendingWrites }) => {
      clearTimeout(timer);
      track('places', hasPendingWrites);
      if (data.length === 0 && fromCache) {
        // Nothing saved here and no answer yet. That is not the same as "no restaurants".
        timer = setTimeout(() => setError('unreachable'), navigator.onLine ? 8000 : 0);
        return;
      }
      setError((current) => (current === 'unreachable' ? null : current));
      setPlaces(data);
      setConfirmed((current) => (current.places === !fromCache ? current : { ...current, places: !fromCache }));
    }, handleError);
    const stopReviews = subscribeToReviews((data, { fromCache, hasPendingWrites }) => {
      track('reviews', hasPendingWrites);
      setReviews(data);
      setConfirmed((current) => (current.reviews === !fromCache ? current : { ...current, reviews: !fromCache }));
    }, handleError);
    const stopMembers = subscribeToFamilyMembers((data, { hasPendingWrites }) => {
      track('members', hasPendingWrites);
      setMembers(data);
    }, handleError);

    return () => {
      clearTimeout(timer);
      stopPlaces();
      stopReviews();
      stopMembers();
    };
  }, [attempt]);

  const settled = confirmed.places && confirmed.reviews && !unsynced.places && !unsynced.reviews;
  useEffect(() => {
    if (!settled) return;
    const path = settleSent(sentBefore, (id) => {
      const item = [...places!, ...reviews!].find((other) => other.id === id);
      return item ? toMillis(item.updatedAt) : null;
    });
    if (path) {
      toast(t('Rekod terdahulu ditolak server. Drafnya masih ada.', 'An earlier record was refused by the server. The draft is still here.'), {
        duration: 10_000,
        action: { label: t('Buka', 'Open'), run: () => navigate(path) },
      });
    }
  }, [settled]);

  const locate = useCallback(() => {
    // The reason for a failure is in locationError.
    getCurrentLocation().catch(() => {});
  }, [getCurrentLocation]);

  useEffect(() => {
    // Never ask for permission on opening. Use it only if it was given before.
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((permission) => permission.state === 'granted' && locate())
      .catch(() => {});
  }, [locate]);

  useEffect(() => {
    const timers = removals.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  /** Hides first and deletes when Undo runs out, so closing the app early keeps the record. */
  const removeLater = useCallback((id: string, message: string, remove: () => Promise<void>) => {
    const unhide = () => setHidden((current) => new Set([...current].filter((other) => other !== id)));
    setHidden((current) => new Set(current).add(id));
    const timer = setTimeout(() => {
      removals.current.delete(timer);
      const removed = remove();
      removed.catch(unhide);
      warnIfRefused(removed, t('Tak dapat dipadam. Cuba lagi.', 'Couldn’t delete it. Try again.'));
    }, UNDO_MS);
    removals.current.add(timer);
    toast(message, {
      duration: UNDO_MS,
      action: {
        label: 'Undo',
        run: () => {
          clearTimeout(timer);
          removals.current.delete(timer);
          unhide();
        },
      },
    });
  }, []);

  const value = useMemo(() => {
    // Someone who was renamed gets the new name on their old reviews too.
    const names = new Map(members.map((m) => [m.id, m.name]));
    const shownReviews = (reviews ?? [])
      .filter((r) => !hidden.has(r.id))
      .map((r) => ({ ...r, memberName: names.get(r.memberId) ?? r.memberName }));
    const byRestaurant: Record<string, Review[]> = {};
    for (const review of shownReviews) (byRestaurant[review.restaurantId] ??= []).push(review);

    const restaurants = (places ?? [])
      .filter((place) => !hidden.has(place.id))
      .map((place) => {
        const own = byRestaurant[place.id] ?? [];
        const latest = latestByMember(own);
        return {
          ...place,
          averageRating: calculateAverageRating(latest).average,
          reviewCount: own.length,
          lastVisit: Math.max(0, ...own.map(visitMillis)),
          fans: describeFans(latest),
        };
      })
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    return {
      restaurants,
      reviews: shownReviews,
      members,
      loading: !places || !reviews,
      error,
      retry: () => setAttempt((n) => n + 1),
      pending: unsynced.places || unsynced.reviews || unsynced.members,
      here,
      locating,
      locationError,
      locate,
      removePlace: (place: Restaurant) =>
        removeLater(place.id, t(`${place.name} dipadam`, `${place.name} deleted`), () =>
          deleteRestaurant(place.id, (reviews ?? []).filter((r) => r.restaurantId === place.id).map((r) => r.id)),
        ),
      removeReview: (review: Review) => removeLater(review.id, t('Review dipadam', 'Review deleted'), () => deleteReview(review.id)),
    };
  }, [places, reviews, members, hidden, error, unsynced, here, locating, locationError, locate, removeLater]);

  return <RestaurantsContext.Provider value={value}>{children}</RestaurantsContext.Provider>;
};

export const useRestaurants = (): RestaurantsContextType => {
  const context = useContext(RestaurantsContext);
  if (!context) throw new Error('useRestaurants must be used within a RestaurantsProvider');
  return context;
};
