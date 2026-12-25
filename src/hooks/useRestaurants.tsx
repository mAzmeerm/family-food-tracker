import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { subscribeToFamilyMembers } from '../services/familyMemberService';
import { subscribeToRestaurants } from '../services/restaurantService';
import { subscribeToReviews } from '../services/reviewService';
import { FamilyMember, Restaurant, Review } from '../types';
import { calculateAverageRating, toMillis } from '../utils/helpers';

interface RestaurantsContextType {
  restaurants: Restaurant[];
  reviews: Review[];
  members: FamilyMember[];
  loading: boolean;
  error: 'denied' | 'unreachable' | null;
  retry: () => void;
}

const RestaurantsContext = createContext<RestaurantsContextType | undefined>(undefined);

/** One live copy of the data for every page. Firestore also keeps it on the device. */
export const RestaurantsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [places, setPlaces] = useState<Restaurant[] | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [error, setError] = useState<RestaurantsContextType['error']>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setError(null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handleError = (err: { code: string }) => {
      console.error('Could not load the food journal:', err);
      setError(err.code === 'permission-denied' ? 'denied' : 'unreachable');
    };

    const stopPlaces = subscribeToRestaurants((data, fromServer) => {
      clearTimeout(timer);
      if (data.length === 0 && !fromServer) {
        // Nothing saved here and no answer yet. That is not the same as "no restaurants".
        timer = setTimeout(() => setError('unreachable'), navigator.onLine ? 8000 : 0);
        return;
      }
      setError((current) => (current === 'unreachable' ? null : current));
      setPlaces(data);
    }, handleError);
    const stopReviews = subscribeToReviews(setReviews, handleError);
    const stopMembers = subscribeToFamilyMembers(setMembers, handleError);

    return () => {
      clearTimeout(timer);
      stopPlaces();
      stopReviews();
      stopMembers();
    };
  }, [attempt]);

  const value = useMemo(() => {
    const byRestaurant: Record<string, Review[]> = {};
    for (const review of reviews ?? []) (byRestaurant[review.restaurantId] ??= []).push(review);

    const restaurants = (places ?? [])
      .map((place) => {
        const { average, count } = calculateAverageRating(byRestaurant[place.id] ?? []);
        return { ...place, averageRating: average, reviewCount: count };
      })
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    return {
      restaurants,
      reviews: reviews ?? [],
      members,
      loading: !places || !reviews,
      error,
      retry: () => setAttempt((n) => n + 1),
    };
  }, [places, reviews, members, error]);

  return <RestaurantsContext.Provider value={value}>{children}</RestaurantsContext.Provider>;
};

export const useRestaurants = (): RestaurantsContextType => {
  const context = useContext(RestaurantsContext);
  if (!context) throw new Error('useRestaurants must be used within a RestaurantsProvider');
  return context;
};
