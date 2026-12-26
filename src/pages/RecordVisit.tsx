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
import { t } from '../utils/settings';

const AT_THE_PLACE_KM = 0.1;
const countReviews = (n: number) => (n === 1 ? '1 review' : `${n} reviews`);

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
      <h1 className="text-3xl font-bold tracking-tight">{t('Makan di mana tadi?', 'Where did you eat?')}</h1>
      <input
        type="search"
        aria-label={t('Cari tempat', 'Search places')}
        placeholder={t('Cari nama atau kawasan', 'Search by name or area')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="field mt-3"
      />
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Link to="/add-restaurant" className="btn">
          <Plus className="size-5 text-brand" aria-hidden="true" />
          {t('Tempat baru', 'New place')}
        </Link>
        {!here && restaurants.length > 0 && (
          <button type="button" onClick={locate} disabled={locating} className="btn">
            <LocateFixed className="size-5 text-brand" aria-hidden="true" />
            {locating ? t('Mencari…', 'Searching…') : t('Yang paling dekat', 'Nearest')}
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
        <p className="py-10 text-center text-muted">{t('Tiada dalam senarai. Tambah sebagai tempat baru.', 'Not on the list. Add it as a new place.')}</p>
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
      warnIfRefused(addFamilyMember(name).saved, t(`${name} tak dapat ditambah.`, `${name} couldn’t be added.`));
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
    warnIfRefused(saved, t(`Review ${place.name} ditolak. Drafnya masih ada.`, `Reviews of ${place.name} were refused. The draft is still here.`), {
      label: t('Buka', 'Open'),
      run: () => navigate(`${placePath}/record`),
    });
    toast(t(`${rated.length} review disimpan`, `${countReviews(rated.length)} saved`));
    if (location.state?.fromPlace) navigate(-1);
    else navigate(placePath, { replace: true });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-xl flex-1 flex-col">
      <div className="flex-1 px-4 py-4">
        <BackButton fallback={placePath} />
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{t('Macam mana tadi?', 'How was it?')}</h1>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="min-w-0 font-semibold break-words text-muted">{place.name}</p>
          <Link to="/record?pick=1" replace className="btn shrink-0">{t('Tukar tempat', 'Change place')}</Link>
        </div>

        <h2 className="label">{t('Bila?', 'When?')}</h2>
        <VisitDay value={value.day} onChange={(day) => change({ day })} />

        <h2 className="label">{t('Siapa ikut?', 'Who came?')}</h2>
        <ul>
          {members.map((member) => (
            <li key={member.id} className="border-b border-hairline py-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate font-semibold">{member.name}</span>
                <StarInput
                  label={t(`Bintang dari ${member.name}`, `Stars from ${member.name}`)}
                  value={value.ratings[member.id] ?? 0}
                  onChange={(rating) => rate(member.id, rating)}
                />
              </div>
              {value.ratings[member.id] > 0 && (
                <textarea
                  rows={1}
                  maxLength={5000}
                  aria-label={t(`Kata ${member.name}`, `${member.name}’s words`)}
                  placeholder={t(`Apa kata ${member.name}? (pilihan)`, `What did ${member.name} think? (optional)`)}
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
            {t('Orang lain', 'Someone else')}
          </button>
        ) : (
          <div className="mt-3 flex gap-2">
            <input
              aria-label={t('Nama ahli baru', 'New member’s name')}
              placeholder={t('Nama', 'Name')}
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
            <button type="button" onClick={handleAddMember} className="btn">{t('Tambah', 'Add')}</button>
          </div>
        )}
        <p className="mt-3 text-sm text-muted">{t('Langkau sesiapa yang tak ikut. Draf disimpan sendiri.', 'Skip anyone who wasn’t there. Drafts save themselves.')}</p>
      </div>

      <div className="action-bar">
        <button type="submit" disabled={!rated.length} className="btn btn-primary flex-1">
          {rated.length ? t(`Simpan ${rated.length} review`, `Save ${countReviews(rated.length)}`) : t('Beri bintang dahulu', 'Give stars first')}
        </button>
      </div>
    </form>
  );
};
