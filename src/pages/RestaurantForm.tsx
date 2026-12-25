import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ImageUploader } from '../components/ImageUploader';
import { LocationPicker } from '../components/LocationPicker';
import { NotFound } from '../components/NotFound';
import { toast } from '../components/Toast';
import { useOnline } from '../hooks/useOnline';
import { useRestaurants } from '../hooks/useRestaurants';
import { addRestaurant, updateRestaurant } from '../services/restaurantService';
import { LocationCoordinates, Restaurant } from '../types';

export const AddRestaurant: React.FC = () => <RestaurantForm />;

export const EditRestaurant: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const restaurant = useRestaurants().restaurants.find((r) => r.id === id);
  return restaurant ? <RestaurantForm key={id} restaurant={restaurant} /> : <NotFound />;
};

const RestaurantForm: React.FC<{ restaurant?: Restaurant }> = ({ restaurant }) => {
  const navigate = useNavigate();
  const online = useOnline();
  const [initial] = useState(
    restaurant && Number.isFinite(restaurant.latitude) && Number.isFinite(restaurant.longitude)
      ? { latitude: restaurant.latitude, longitude: restaurant.longitude }
      : undefined,
  );
  const [name, setName] = useState(restaurant?.name ?? '');
  const [coords, setCoords] = useState<LocationCoordinates | undefined>(initial);
  const [address, setAddress] = useState(restaurant?.address ?? '');
  const [addressTyped, setAddressTyped] = useState(false);
  const [photos, setPhotos] = useState(restaurant?.photos ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handlePick = (picked: LocationCoordinates, pickedAddress: string, placeName?: string) => {
    setCoords(picked);
    // The address follows the pin, unless the family typed their own.
    if (!addressTyped) setAddress(pickedAddress);
    if (placeName) setName((current) => current.trim() ? current : placeName);
  };

  const blocker = !online
    ? 'You’re offline. Reconnect to save.'
    : uploading
      ? 'Waiting for the photos to finish'
      : !name.trim()
        ? 'Add a name to save'
        : !coords
          ? 'Set the location to save'
          : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blocker || saving || !coords) return;
    setSaving(true);
    setError('');
    try {
      const data = {
        name: name.trim(),
        latitude: coords.latitude,
        longitude: coords.longitude,
        address: address.trim() || null,
        photos,
      };
      let id = restaurant?.id;
      if (id) await updateRestaurant(id, data);
      else id = (await addRestaurant(data)).id;
      toast('Place saved');
      navigate(`/restaurant/${id}`, { replace: true });
    } catch {
      setError('The place could not be saved. Nothing you typed is lost, so try again.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="text-3xl font-bold tracking-tight">{restaurant ? 'Edit place' : 'Add a place'}</h1>

      <label htmlFor="restaurant-name" className="label">Name</label>
      <input
        id="restaurant-name"
        maxLength={200}
        autoComplete="off"
        placeholder="What’s the place called?"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="field"
      />

      <LocationPicker initial={initial} onPick={handlePick} />

      <label htmlFor="restaurant-address" className="label">Address</label>
      <input
        id="restaurant-address"
        maxLength={1000}
        autoComplete="off"
        placeholder="Fills in from the pin"
        value={address}
        onChange={(e) => {
          setAddress(e.target.value);
          setAddressTyped(Boolean(e.target.value.trim()));
        }}
        className="field"
      />

      <ImageUploader images={photos} onChange={setPhotos} uploading={uploading} onUploadingChange={setUploading} />

      {error && <p role="alert" className="error mt-5">{error}</p>}
      <button type="submit" disabled={saving || Boolean(blocker)} aria-describedby="save-hint" className="btn btn-primary mt-6 w-full">
        {saving ? 'Saving…' : 'Save'}
      </button>
      <p id="save-hint" className="mt-2 min-h-5 text-center text-sm text-muted">{blocker}</p>
      <Link to={restaurant ? `/restaurant/${restaurant.id}` : '/'} replace className="btn mt-1 w-full">Cancel</Link>
    </form>
  );
};
