import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRestaurants } from '../hooks/useRestaurants';
import { Score } from '../components/RestaurantCard';
import { RestaurantMap } from '../components/RestaurantMap';
import { photoUrl } from '../utils/helpers';

export const FoodMap: React.FC = () => {
  const { restaurants } = useRestaurants();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => {
    const text = query.toLowerCase().trim();
    return restaurants.filter((r) => `${r.name} ${r.address ?? ''}`.toLowerCase().includes(text));
  }, [restaurants, query]);
  const selected = shown.find((r) => r.id === selectedId);

  useEffect(() => {
    const chip = chipsRef.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (chip) chipsRef.current!.scrollTo({ left: chip.offsetLeft - 16 });
  }, [selectedId]);

  if (restaurants.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Nothing on the map yet</h1>
        <p className="mt-2 mb-5 text-muted">Places you add will show up here.</p>
        <Link to="/add-restaurant" className="btn btn-primary">Add a place</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="sr-only">Food map</h1>
      <div className="px-4 pt-3 md:px-6">
        <input
          type="search"
          aria-label="Filter the map"
          placeholder="Filter by name or area"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field md:max-w-sm"
        />
      </div>
      <div ref={chipsRef} className="relative flex shrink-0 gap-2 overflow-x-auto px-4 py-2.5 whitespace-nowrap md:px-6">
        {shown.length === 0 ? (
          <p className="flex min-h-11 items-center text-muted">No places match “{query.trim()}”</p>
        ) : (
          <>
            <button type="button" aria-pressed={!selected} onClick={() => setSelectedId(null)} className="btn shrink-0">
              Show all
            </button>
            {shown.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={r.id === selectedId}
                onClick={() => setSelectedId(r.id)}
                className="btn shrink-0"
              >
                {r.name}
              </button>
            ))}
          </>
        )}
      </div>
      <div className="relative min-h-72 flex-1">
        <RestaurantMap
          restaurants={shown}
          selectedId={selected?.id}
          onSelect={setSelectedId}
          className="!absolute inset-0"
        />
      </div>
      {selected && (
        <div className="flex items-center gap-3 border-t border-hairline px-4 py-3 md:px-6">
          {selected.photos?.[0] && (
            <img src={photoUrl(selected.photos[0], 200)} alt="" className="h-16 w-20 shrink-0 rounded-xl bg-peach object-cover" />
          )}
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 leading-snug font-bold">{selected.name}</h2>
            <p className="text-sm text-muted"><Score value={selected.averageRating} /></p>
          </div>
          <Link to={`/restaurant/${selected.id}`} className="btn btn-primary">Open</Link>
        </div>
      )}
    </div>
  );
};
