import type { LocationCoordinates, PlaceFilter, Restaurant, Review } from '../types';
import { t } from './settings';

/** Firestore Timestamp (or nothing yet) to milliseconds. */
export const toMillis = (timestamp: any): number =>
  timestamp?.toMillis?.() ?? (timestamp?.seconds ? timestamp.seconds * 1000 : 0);

export const formatDate = (timestamp: any): string => {
  const millis = toMillis(timestamp);
  if (!millis) return '';
  return new Intl.DateTimeFormat(t('ms-MY', 'en-GB'), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(millis));
};

/** Directions to the exact saved pin. Searching by name can land on another branch. */
export const getDirectionsUrl = (latitude: number, longitude: number): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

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
    input.match(/\/maps\/(?:search|place)\/(-?\d+\.\d+),[\s+]*(-?\d+\.\d+)/) ??
    input.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ??
    input.match(/^\(?(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\)?$/);
  if (!match) return null;

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
};

/** Finds a Google Maps link that needs looking up, even when the shop's name was pasted with it. */
export const findMapsLink = (text: string): string | null =>
  text.match(/https:\/\/(?:maps\.app\.goo\.gl|share\.google|goo\.gl\/maps|(?:www\.|maps\.)?google\.com(?:\.my)?)[/?]\S+/)?.[0] ?? null;

export const calculateAverageRating = (
  reviews: { rating: number }[]
): { average: number | null; count: number } => {
  const ratings = reviews.map((r) => Number(r.rating)).filter((r) => r >= 1 && r <= 5);
  if (ratings.length === 0) return { average: null, count: 0 };

  const sum = ratings.reduce((total, rating) => total + rating, 0);
  return { average: Math.round((sum / ratings.length) * 10) / 10, count: ratings.length };
};

/** When the meal was. */
export const visitMillis = (review: Pick<Review, 'visitedAt' | 'createdAt'>): number =>
  toMillis(review.visitedAt) || toMillis(review.createdAt);

/** One review per person, their latest, so frequent visitors do not outweigh everyone else. */
export const latestByMember = (reviews: Review[]): Review[] => {
  const latest = new Map<string, Review>();
  for (const review of reviews) {
    const current = latest.get(review.memberId);
    if (!current || visitMillis(review) > visitMillis(current)) latest.set(review.memberId, review);
  }
  return [...latest.values()];
};

/** "Ibu paling suka", from everyone's latest review. Empty when nobody gave 4 or more. */
export const describeFans = (latest: Review[]): string => {
  const best = Math.max(0, ...latest.map((r) => r.rating));
  if (best < 4) return '';
  if (latest.length > 1 && latest.every((r) => r.rating >= 4)) return t('Semua suka', 'Everyone likes it');
  const names = latest.filter((r) => r.rating === best).map((r) => r.memberName);
  const list = new Intl.ListFormat(t('ms', 'en-GB')).format(names);
  return t(`${list} paling suka`, `${list} ${names.length > 1 ? 'like' : 'likes'} it most`);
};

export const distanceKm = (a: LocationCoordinates, b: LocationCoordinates): number => {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

export const formatDistance = (km: number): string =>
  km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`;

const DAY = 86_400_000;
const startOfDay = (millis: number) => new Date(millis).setHours(0, 0, 0, 0);

export const timeAgo = (millis: number, now = Date.now()): string => {
  const days = Math.round((startOfDay(now) - startOfDay(millis)) / DAY);
  if (days <= 0) return t('hari ini', 'today');
  if (days === 1) return t('semalam', 'yesterday');
  if (days < 14) return t(`${days} hari lepas`, `${days} days ago`);
  if (days < 60) return t(`${Math.round(days / 7)} minggu lepas`, `${Math.round(days / 7)} weeks ago`);
  if (days < 365) return t(`${Math.round(days / 30)} bulan lepas`, `${Math.round(days / 30)} months ago`);
  const years = Math.floor(days / 365);
  return t(`${years} tahun lepas`, years === 1 ? '1 year ago' : `${years} years ago`);
};

export const isWanted = (place: Restaurant): boolean => place.status === 'want' && !place.reviewCount;

export const filterPlaces = (
  places: Restaurant[],
  filter: PlaceFilter,
  query: string,
  here: LocationCoordinates | null,
): Restaurant[] => {
  const text = query.toLowerCase().trim();
  const found = places.filter((p) => `${p.name} ${p.address ?? ''}`.toLowerCase().includes(text));
  if (filter === 'want') return found.filter(isWanted);
  if (filter === 'recent') return found.filter((p) => p.lastVisit).sort((a, b) => b.lastVisit! - a.lastVisit!);
  if (filter === 'overdue') return found.filter((p) => p.lastVisit).sort((a, b) => a.lastVisit! - b.lastVisit!);
  if (filter === 'near' && here) return found.sort((a, b) => distanceKm(here, a) - distanceKm(here, b));
  return found.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
};

/** Up to three different places, each with a reason worth discussing. */
export const suggestPlaces = (
  places: Restaurant[],
  here: LocationCoordinates | null,
  now = Date.now(),
): { place: Restaurant; reason: string }[] => {
  // Skip what they just ate, unless that leaves too little to choose from.
  const rested = places.filter((p) => now - (p.lastVisit ?? 0) > 7 * DAY);
  const pool = rested.length >= 3 ? rested : places;
  const good = pool.filter((p) => (p.averageRating ?? 0) >= 3 || !p.reviewCount);

  const loved = filterPlaces(good.filter((p) => p.reviewCount), 'loved', '', here);
  const reasonLoved = (p: Restaurant) => [`${t('Skor', 'Scores')} ${p.averageRating!.toFixed(1)}`, p.fans].filter(Boolean).join(', ');
  const ideas: [Restaurant[], (p: Restaurant) => string][] = [
    [here ? filterPlaces(good, 'near', '', here).slice(0, 1) : [], (p) => `${t('Paling dekat', 'Nearest')}, ${formatDistance(distanceKm(here!, p))}`],
    [loved.slice(0, 1), reasonLoved],
    [filterPlaces(good, 'want', '', here).slice(0, 1), () => t('Nak cuba, belum pernah pergi', 'To try, not visited yet')],
    [filterPlaces(good, 'overdue', '', here), (p) => `${t('Kali terakhir', 'Last visit')} ${timeAgo(p.lastVisit!, now)}`],
  ];

  const chosen: { place: Restaurant; reason: string }[] = [];
  for (const [candidates, reason] of ideas) {
    // One place per idea, except the last, which fills whatever is left.
    for (const place of candidates) {
      if (chosen.length < 3 && !chosen.some((c) => c.place.id === place.id)) chosen.push({ place, reason: reason(place) });
    }
  }
  return chosen;
};

/** Local date for a date field. toISOString would give yesterday's date before 8am in Malaysia. */
export const toDayInput = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

/** Back from a date field. Today means now; any other day is stored as noon. */
export const fromDayInput = (day: string, now = new Date()): Date =>
  day === toDayInput(now) ? now : new Date(`${day}T12:00`);
