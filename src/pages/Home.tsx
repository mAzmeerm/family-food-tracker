import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRestaurants } from '../hooks/useRestaurants';
import { SortOption } from '../types';
import { RestaurantCard } from '../components/RestaurantCard';

const SORTS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'highest_rating', label: 'Top rated' },
  { value: 'name', label: 'A to Z' },
];

export const Home: React.FC = () => {
  const { restaurants, reviews } = useRestaurants();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');

  const shown = useMemo(() => {
    const text = query.toLowerCase().trim();
    const matches = restaurants.filter((r) => `${r.name} ${r.address ?? ''}`.toLowerCase().includes(text));
    // The shared list already arrives newest first.
    if (sort === 'highest_rating') matches.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
    if (sort === 'name') matches.sort((a, b) => a.name.localeCompare(b.name));
    return matches;
  }, [restaurants, query, sort]);

  if (restaurants.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">No places yet</h1>
        <p className="mt-2 mb-5 text-muted">Add the first place your family has tried.</p>
        <Link to="/add-restaurant" className="btn btn-primary">Add a place</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-10">
      <h1 className="text-3xl font-bold tracking-tight">Where we’ve eaten</h1>
      <p className="mt-1 text-muted">
        {restaurants.length} {restaurants.length === 1 ? 'place' : 'places'}, {reviews.length} family{' '}
        {reviews.length === 1 ? 'review' : 'reviews'}
      </p>

      <div className="mt-4 flex flex-col gap-2.5 md:flex-row">
        <input
          type="search"
          aria-label="Search places"
          placeholder="Search by name or area"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field md:max-w-sm"
        />
        <div role="group" aria-label="Sort" className="flex gap-2">
          {SORTS.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={sort === value} onClick={() => setSort(value)} className="btn">
              {label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="py-16 text-center">
          <h2 className="text-lg font-bold break-words">No places match “{query.trim()}”</h2>
          <p className="mt-1 mb-4 text-muted">Try part of the name or the area.</p>
          <button type="button" onClick={() => setQuery('')} className="btn">Clear search</button>
        </div>
      ) : (
        <div className="mt-6 grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      )}
    </div>
  );
};
