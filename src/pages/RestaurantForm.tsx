import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BackButton, useGoBack } from '../components/BackButton';
import { ImageUploader } from '../components/ImageUploader';
import { LocationPicker } from '../components/LocationPicker';
import { NotFound } from '../components/NotFound';
import { toast, warnIfRefused } from '../components/Toast';
import { useDraft } from '../hooks/useDraft';
import { useRestaurants } from '../hooks/useRestaurants';
import { addRestaurant, updateRestaurant } from '../services/restaurantService';
import { LocationCoordinates, Restaurant } from '../types';
import { keepUntilSaved } from '../utils/drafts';
import { toMillis } from '../utils/helpers';
import { t } from '../utils/settings';

export const AddRestaurant: React.FC = () => <RestaurantForm />;

export const EditRestaurant: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const restaurant = useRestaurants().restaurants.find((r) => r.id === id);
  return restaurant ? <RestaurantForm key={id} restaurant={restaurant} /> : <NotFound />;
};

const RestaurantForm: React.FC<{ restaurant?: Restaurant }> = ({ restaurant }) => {
  const navigate = useNavigate();
  const goBack = useGoBack(restaurant ? `/restaurant/${restaurant.id}` : '/');
  const { restaurants } = useRestaurants();
  const draftKey = `place:${restaurant?.id ?? 'new'}`;
  const { value, change, discard, restored, startOver } = useDraft(draftKey, {
    name: restaurant?.name ?? '',
    coords: (restaurant && Number.isFinite(restaurant.latitude) && Number.isFinite(restaurant.longitude)
      ? { latitude: restaurant.latitude, longitude: restaurant.longitude }
      : null) as LocationCoordinates | null,
    address: restaurant?.address ?? '',
    addressTyped: false,
    photos: restaurant?.photos ?? [],
    want: restaurant?.status === 'want',
  });
  const { name, coords, address, photos, want } = value;
  const [formKey, setFormKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  // The new place reaches the shared list a moment after saving. The next page needs it there.
  const listed = savedId !== null && restaurants.some((r) => r.id === savedId);
  useEffect(() => {
    if (listed) navigate(want ? `/restaurant/${savedId}` : `/restaurant/${savedId}/record`, { replace: true });
  }, [listed]);

  const handlePick = (picked: LocationCoordinates, pickedAddress: string, placeName?: string) =>
    change((current) => ({
      coords: picked,
      // The address follows the pin, unless the family typed their own.
      address: current.addressTyped ? current.address : pickedAddress,
      name: placeName && !current.name.trim() ? placeName : current.name,
    }));

  const blocker = uploading
    ? t('Tunggu gambar siap dimuat naik', 'Wait for the photos to upload')
    : !name.trim()
      ? t('Isi nama untuk simpan', 'Add a name to save')
      : !coords
        ? t('Tetapkan lokasi untuk simpan', 'Set the location to save')
        : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (blocker || savedId || !coords) return;
    const data = {
      name,
      latitude: coords.latitude,
      longitude: coords.longitude,
      address,
      photos,
      status: want ? ('want' as const) : null,
    };
    const added = restaurant ? null : addRestaurant(data);
    const saved = added ? added.saved : updateRestaurant(restaurant!.id, data);

    const path = restaurant ? `/edit-restaurant/${restaurant.id}` : '/add-restaurant';

    discard();
    keepUntilSaved(
      {
        docId: added?.id ?? restaurant!.id,
        draftKey,
        value,
        path,
        before: restaurant && toMillis(restaurant.updatedAt),
      },
      saved,
    );
    warnIfRefused(saved, t(`${name.trim()} ditolak. Drafnya masih ada.`, `${name.trim()} was refused. The draft is still here.`), {
      label: t('Buka', 'Open'),
      run: () => navigate(path),
    });
    toast(want && added ? t('Masuk senarai nak cuba', 'Added to places to try') : t('Tempat disimpan', 'Place saved'));
    if (added) setSavedId(added.id);
    else goBack();
  };

  return (
    <form key={formKey} onSubmit={handleSubmit} className="mx-auto w-full max-w-2xl px-4 py-4">
      <BackButton fallback={restaurant ? `/restaurant/${restaurant.id}` : '/'} />
      <h1 className="mt-3 text-3xl font-bold tracking-tight">{restaurant ? t('Edit tempat', 'Edit place') : t('Tempat baru', 'New place')}</h1>

      {restored && (
        <div className="notice mt-3 flex items-center justify-between gap-3">
          <p>{t('Draf kau yang tadi dibuka semula.', 'Your earlier draft was reopened.')}</p>
          <button
            type="button"
            onClick={() => {
              startOver();
              setFormKey((n) => n + 1);
            }}
            className="btn shrink-0"
          >
            {t('Mula semula', 'Start over')}
          </button>
        </div>
      )}

      <label htmlFor="restaurant-name" className="label">{t('Nama', 'Name')}</label>
      <input
        id="restaurant-name"
        maxLength={200}
        autoComplete="off"
        placeholder={t('Apa nama tempat ni?', 'What is this place called?')}
        value={name}
        onChange={(e) => change({ name: e.target.value })}
        className="field"
      />

      {!restaurant?.reviewCount && (
        <>
          <p className="label">{t('Dah pergi?', 'Been there?')}</p>
          <div role="group" aria-label={t('Dah pergi?', 'Been there?')} className="flex gap-2">
            <button type="button" aria-pressed={!want} onClick={() => change({ want: false })} className="btn">{t('Dah pergi', 'Been there')}</button>
            <button type="button" aria-pressed={want} onClick={() => change({ want: true })} className="btn">{t('Nak cuba', 'Want to try')}</button>
          </div>
        </>
      )}

      <LocationPicker initial={coords ?? undefined} onPick={handlePick} />

      <label htmlFor="restaurant-address" className="label">{t('Alamat', 'Address')}</label>
      <input
        id="restaurant-address"
        maxLength={1000}
        autoComplete="off"
        placeholder={t('Diisi sendiri daripada pin', 'Filled in from the pin')}
        value={address}
        onChange={(e) => change({ address: e.target.value, addressTyped: Boolean(e.target.value.trim()) })}
        className="field"
      />

      <ImageUploader
        images={photos}
        onChange={(update) => change((current) => ({ photos: update(current.photos) }))}
        uploading={uploading}
        onUploadingChange={setUploading}
      />

      <button type="submit" disabled={Boolean(blocker || savedId)} aria-describedby="save-hint" className="btn btn-primary mt-6 w-full">
        {restaurant || want ? t('Simpan', 'Save') : t('Simpan dan beri bintang', 'Save and give stars')}
      </button>
      <p id="save-hint" className="mt-2 min-h-5 text-center text-sm text-muted">{blocker}</p>
      <button
        type="button"
        onClick={() => {
          discard();
          goBack();
        }}
        className="btn mt-1 w-full"
      >
        {t('Batal', 'Cancel')}
      </button>
    </form>
  );
};
