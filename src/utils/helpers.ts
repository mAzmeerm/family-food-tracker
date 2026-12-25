import type { LocationCoordinates } from '../types';

/** Firestore Timestamp (or nothing yet) to milliseconds. */
export const toMillis = (timestamp: any): number =>
  timestamp?.toMillis?.() ?? (timestamp?.seconds ? timestamp.seconds * 1000 : 0);

export const formatDate = (timestamp: any): string => {
  const millis = toMillis(timestamp);
  if (!millis) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(millis));
};

/** Opens the exact saved pin. Searching by name can land on another branch. */
export const getGoogleMapsUrl = (latitude: number, longitude: number): string =>
  `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

/** Ask Cloudinary for a photo no larger than it will be shown. */
export const photoUrl = (url: string, width: number): string =>
  url.startsWith('https://res.cloudinary.com/')
    ? url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
    : url;

/** Reads "3.0738, 101.5183" or a full Google Maps link. Returns null if there is no location in it. */
export const parseLocation = (text: string): LocationCoordinates | null => {
  let input = text.trim();
  try {
    input = decodeURIComponent(input);
  } catch {
    // Not URL-encoded; use it as typed.
  }

  // In a place link, !3d/!4d is the place itself; @lat,lng is only where the map was centred.
  const match =
    input.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ??
    input.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/) ??
    input.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ??
    input.match(/^\(?(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\)?$/);
  if (!match) return null;

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
};

export const calculateAverageRating = (
  reviews: { rating: number }[]
): { average: number | null; count: number } => {
  const ratings = reviews.map((r) => Number(r.rating)).filter((r) => r >= 1 && r <= 5);
  if (ratings.length === 0) return { average: null, count: 0 };

  const sum = ratings.reduce((total, rating) => total + rating, 0);
  return { average: Math.round((sum / ratings.length) * 10) / 10, count: ratings.length };
};
