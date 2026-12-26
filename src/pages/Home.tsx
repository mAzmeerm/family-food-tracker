import React, { lazy, Suspense, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { List, MapPin } from 'lucide-react';
import { InstallButton } from '../components/InstallButton';
import { Loading } from '../components/Loading';
import { PlaceRow } from '../components/PlaceRow';
import { useRestaurants } from '../hooks/useRestaurants';
import { PlaceFilter } from '../types';
import { filterPlaces, suggestPlaces } from '../utils/helpers';
import { t } from '../utils/settings';

const RestaurantMap = lazy(() => import('../components/RestaurantMap').then((m) => ({ default: m.RestaurantMap })));

const FILTERS: { value: PlaceFilter; label: string; empty: string }[] = [
  { value: 'near', label: t('Dekat', 'Nearby'), empty: '' },
  { value: 'loved', label: t('Paling suka', 'Best liked'), empty: '' },
  { value: 'recent', label: t('Baru pergi', 'Recent'), empty: t('Belum ada lawatan yang direkod.', 'No visits recorded yet.') },
  { value: 'overdue', label: t('Lama tak pergi', 'Long ago'), empty: t('Belum ada lawatan yang direkod.', 'No visits recorded yet.') },
  { value: 'want', label: t('Nak cuba', 'To try'), empty: t('Senarai nak cuba masih kosong. Tambah tempat baru dan pilih “Nak cuba”.', 'Nothing to try yet. Add a new place and choose “Want to try”.') },
];

export const Home: React.FC = () => {
  const { restaurants, here, locating, locationError, locate } = useRestaurants();
  // Kept in the address, so Back returns to the same list.
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [suggesting, setSuggesting] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const setParam = (name: string, value: string) => {
    // Read the address itself: `params` can lag behind when two changes come close together.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  const onMap = params.get('view') === 'map';
  const filter =
    FILTERS.find((f) => f.value === params.get('f')) ?? FILTERS.find((f) => f.value === (here ? 'near' : 'loved'))!;
  const shown = filterPlaces(restaurants, filter.value, query, here);
  const selected = shown.find((p) => p.id === selectedId);

  if (restaurants.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">{t('Belum ada tempat', 'No places yet')}</h1>
        <p className="mt-2 mb-5 text-muted">{t('Tambah tempat pertama yang keluarga kau pernah makan, atau nak cuba.', 'Add the first place your family has eaten at, or wants to try.')}</p>
        <Link to="/add-restaurant" className="btn btn-primary">{t('Tambah tempat', 'Add a place')}</Link>
        <InstallButton className="mt-8 md:hidden" />
      </div>
    );
  }

  const chooseFilter = (value: PlaceFilter) => {
    setParam('f', value);
    setSuggesting(false);
    if (value === 'near' && !here) locate();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 md:px-6 md:py-8">
      <InstallButton className="mb-4 md:hidden" />
      <h1 className="text-3xl font-bold tracking-tight">{t('Nak makan mana?', 'Where shall we eat?')}</h1>

      <input
        type="search"
        aria-label={t('Cari tempat', 'Search places')}
        placeholder={t('Cari nama atau kawasan', 'Search by name or area')}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setParam('q', e.target.value);
        }}
        className="field mt-3 md:max-w-sm"
      />

      <div role="group" aria-label={t('Tapis', 'Show')} className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map(({ value, label }) => (
          <button key={value} type="button" aria-pressed={filter.value === value} onClick={() => chooseFilter(value)} className="btn px-3.5">
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex gap-2 md:max-w-sm">
        <button type="button" aria-expanded={suggesting} onClick={() => setSuggesting(!suggesting)} className="btn btn-primary flex-1">
          {suggesting ? t('Tutup cadangan', 'Hide suggestions') : t('Cadangkan 3', 'Suggest 3')}
        </button>
        <button type="button" onClick={() => setParam('view', onMap ? '' : 'map')} className="btn">
          {onMap ? <List className="size-5" aria-hidden="true" /> : <MapPin className="size-5" aria-hidden="true" />}
          {onMap ? t('Senarai', 'List') : t('Peta', 'Map')}
        </button>
      </div>

      <div role="status">
        {filter.value === 'near' && !here && (locating || locationError) && (
          <p className="notice mt-3">{locating ? t('Mencari lokasi kau…', 'Finding your location…') : locationError}</p>
        )}
      </div>

      {suggesting && (
        <section aria-labelledby="suggestions" className="mt-3 rounded-2xl bg-soft px-3 pt-3 pb-1 md:max-w-xl">
          <h2 id="suggestions" className="font-bold">{t('Tiga untuk dibincang', 'Three to talk over')}</h2>
          {suggestPlaces(restaurants, here).map(({ place, reason }) => (
            <PlaceRow key={place.id} place={place} reason={reason} />
          ))}
        </section>
      )}

      {onMap && (
        <Suspense fallback={<Loading />}>
          <RestaurantMap
            restaurants={shown}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            className="mt-3 h-[42dvh] min-h-64 rounded-2xl"
          />
          {selected && (
            <div className="mt-2 rounded-2xl bg-soft px-3">
              <PlaceRow place={selected} />
            </div>
          )}
        </Suspense>
      )}

      {shown.length === 0 ? (
        <div className="py-14 text-center">
          <h2 className="text-lg font-bold break-words">
            {query.trim() ? `${t('Tiada yang sepadan dengan', 'Nothing matches')} “${query.trim()}”` : filter.empty}
          </h2>
          {query.trim() ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setParam('q', '');
              }}
              className="btn mt-4"
            >
              {t('Kosongkan carian', 'Clear search')}
            </button>
          ) : (
            <Link to="/add-restaurant" className="btn mt-4">{t('Tambah tempat', 'Add a place')}</Link>
          )}
        </div>
      ) : (
        <ul className="mt-2 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {shown.filter((p) => !onMap || p !== selected).map((place) => (
            <li key={place.id} className="border-b border-hairline">
              <PlaceRow place={place} onSelect={onMap ? () => setSelectedId(place.id) : undefined} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
