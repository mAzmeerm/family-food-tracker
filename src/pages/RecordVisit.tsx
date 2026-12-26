import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { LocateFixed, Plus } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { NotFound } from '../components/NotFound';
import { PlaceRow } from '../components/PlaceRow';
import { StarInput } from '../components/Rating';
import { toast, warnIfRefused } from '../components/Toast';
import { VisitDay } from '../components/VisitDay';
import { useDraft } from '../hooks/useDraft';
import { useRestaurants } from '../hooks/useRestaurants';
import { addFamilyMember } from '../services/familyMemberService';
import { addReviews } from '../services/reviewService';
import { Restaurant } from '../types';
import { keepUntilSaved } from '../utils/drafts';
import { distanceKm, filterPlaces, fromDayInput, toDayInput } from '../utils/helpers';

const AT_THE_PLACE_KM = 0.1;

/** Which place? Goes straight on when the phone is already at one. */
export const PickPlace: React.FC = () => {
  const { restaurants, here, locating, locationError, locate } = useRestaurants();
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');

  const places = filterPlaces(restaurants, 'near', query, here);
  if (here && !params.has('pick') && !query && places[0] && distanceKm(here, places[0]) <= AT_THE_PLACE_KM) {
    return <Navigate to={`/restaurant/${places[0].id}/record`} replace />;
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-5 md:py-8">
      <h1 className="text-3xl font-bold tracking-tight">Makan di mana tadi?</h1>
      <input
        type="search"
        aria-label="Cari tempat"
        placeholder="Cari nama atau kawasan"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="field mt-3"
      />
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Link to="/add-restaurant" className="btn">
          <Plus className="size-5 text-brand" aria-hidden="true" />
          Tempat baru
        </Link>
        {!here && restaurants.length > 0 && (
          <button type="button" onClick={locate} disabled={locating} className="btn">
            <LocateFixed className="size-5 text-brand" aria-hidden="true" />
            {locating ? 'Mencari…' : 'Yang paling dekat'}
          </button>
        )}
      </div>
      {locationError && <p role="alert" className="error mt-2.5">{locationError}</p>}

      <ul className="mt-2">
        {places.map((place) => (
          <li key={place.id} className="border-b border-hairline">
            <PlaceRow place={place} to={`/restaurant/${place.id}/record`} />
          </li>
        ))}
      </ul>
      {places.length === 0 && query && (
        <p className="py-10 text-center text-muted">Tiada dalam senarai. Tambah sebagai tempat baru.</p>
      )}
    </div>
  );
};

export const RecordVisit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const place = useRestaurants().restaurants.find((r) => r.id === id);
  return place ? <RecordForm key={id} place={place} /> : <NotFound />;
};

const RecordForm: React.FC<{ place: Restaurant }> = ({ place }) => {
  const { members } = useRestaurants();
  const navigate = useNavigate();
  const location = useLocation();
  const draftKey = `record:${place.id}`;
  const { value, change, discard } = useDraft(draftKey, {
    day: toDayInput(new Date()),
    ratings: {} as Record<string, number>,
    notes: {} as Record<string, string>,
  });
  const [newName, setNewName] = useState<string | null>(null);

  const rated = members.filter((m) => value.ratings[m.id]);
  const placePath = `/restaurant/${place.id}`;

  const rate = (memberId: string, rating: number) =>
    change(({ ratings }) => ({
      // The same star again takes the rating away.
      ratings: { ...ratings, [memberId]: ratings[memberId] === rating ? 0 : rating },
    }));

  const handleAddMember = () => {
    const name = newName!.trim();
    if (name && !members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
      warnIfRefused(addFamilyMember(name).saved, `${name} tak dapat ditambah.`);
    }
    setNewName(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rated.length) return;
    const { id, saved } = addReviews(
      place.id,
      fromDayInput(value.day),
      rated.map((member) => ({ member, rating: value.ratings[member.id], feedback: value.notes[member.id] ?? '' })),
    );
    discard();
    keepUntilSaved({ docId: id, draftKey, value, path: `${placePath}/record` }, saved);
    warnIfRefused(saved, `Review ${place.name} ditolak. Drafnya masih ada.`, {
      label: 'Buka',
      run: () => navigate(`${placePath}/record`),
    });
    toast(`${rated.length} review disimpan`);
    if (location.state?.fromPlace) navigate(-1);
    else navigate(placePath, { replace: true });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-xl flex-1 flex-col">
      <div className="flex-1 px-4 py-4">
        <BackButton fallback={placePath} />
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Macam mana tadi?</h1>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="min-w-0 font-semibold break-words text-muted">{place.name}</p>
          <Link to="/record?pick=1" replace className="btn shrink-0">Tukar tempat</Link>
        </div>

        <h2 className="label">Bila?</h2>
        <VisitDay value={value.day} onChange={(day) => change({ day })} />

        <h2 className="label">Siapa ikut?</h2>
        <ul>
          {members.map((member) => (
            <li key={member.id} className="border-b border-hairline py-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate font-semibold">{member.name}</span>
                <StarInput
                  label={`Bintang dari ${member.name}`}
                  value={value.ratings[member.id] ?? 0}
                  onChange={(rating) => rate(member.id, rating)}
                />
              </div>
              {value.ratings[member.id] > 0 && (
                <textarea
                  rows={1}
                  maxLength={5000}
                  aria-label={`Kata ${member.name}`}
                  placeholder={`Apa kata ${member.name}? (pilihan)`}
                  value={value.notes[member.id] ?? ''}
                  onChange={(e) => {
                    const note = e.target.value;
                    change(({ notes }) => ({ notes: { ...notes, [member.id]: note } }));
                  }}
                  className="field mb-2 field-sizing-content"
                />
              )}
            </li>
          ))}
        </ul>

        {newName === null ? (
          <button type="button" onClick={() => setNewName('')} className="btn mt-3">
            <Plus className="size-5 text-brand" aria-hidden="true" />
            Orang lain
          </button>
        ) : (
          <div className="mt-3 flex gap-2">
            <input
              aria-label="Nama ahli baru"
              placeholder="Nama"
              autoFocus
              maxLength={100}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                handleAddMember();
              }}
              className="field"
            />
            <button type="button" onClick={handleAddMember} className="btn">Tambah</button>
          </div>
        )}
        <p className="mt-3 text-sm text-muted">Langkau sesiapa yang tak ikut. Draf disimpan sendiri.</p>
      </div>

      <div className="action-bar">
        <button type="submit" disabled={!rated.length} className="btn btn-primary flex-1">
          {rated.length ? `Simpan ${rated.length} review` : 'Beri bintang dahulu'}
        </button>
      </div>
    </form>
  );
};
