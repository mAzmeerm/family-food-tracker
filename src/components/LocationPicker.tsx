import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Loader2, LocateFixed } from 'lucide-react';
import { LocationCoordinates } from '../types';
import { useGeolocation } from '../hooks/useGeolocation';
import { locateMapsLink, PlaceSuggestion, reverseGeocode, searchPlaces, searchPlacesOnce } from '../services/geocodingService';
import { findMapsLink, parseLocation } from '../utils/helpers';
import { createMap, pinIcon } from './leafletMap';
import { t } from '../utils/settings';

interface LocationPickerProps {
  initial?: LocationCoordinates;
  /** Called at once with the new point, then again when its address is found. */
  onPick: (coords: LocationCoordinates, address: string, placeName?: string) => void;
}

const KUALA_LUMPUR: LocationCoordinates = { latitude: 3.139, longitude: 101.6869 };
const CLOSE_ZOOM = 18;

type Search = { state: 'idle' | 'searching' | 'manual' | 'none' | 'failed' } | { state: 'found'; places: PlaceSuggestion[] };

export const LocationPicker: React.FC<LocationPickerProps> = ({ initial, onPick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const lookupRef = useRef(0);
  const pasteRef = useRef(0);
  const searchAbort = useRef(new AbortController());
  const photonDown = useRef(false);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const [placed, setPlaced] = useState(Boolean(initial));
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<Search>({ state: 'idle' });
  const [pasted, setPasted] = useState('');
  const [message, setMessage] = useState('');
  const { getCurrentLocation, loading: locating, error: gpsError, clearLocationError } = useGeolocation();

  const putMarker = ({ latitude, longitude }: LocationCoordinates) => {
    if (markerRef.current) {
      markerRef.current.setLatLng([latitude, longitude]);
      return;
    }
    markerRef.current = L.marker([latitude, longitude], { icon: pinIcon(), draggable: true, alt: t('Lokasi tempat', 'Place location') })
      .on('dragend', () => {
        const point = markerRef.current!.getLatLng();
        setMessage('');
        placeMarker({ latitude: point.lat, longitude: point.lng });
      })
      .addTo(mapRef.current!);
  };

  const placeMarker = async (coords: LocationCoordinates, zoom?: number, known?: PlaceSuggestion) => {
    const lookup = ++lookupRef.current;
    putMarker(coords);
    setPlaced(true);
    clearLocationError();
    const map = mapRef.current!;
    map.setView([coords.latitude, coords.longitude], Math.max(map.getZoom(), zoom ?? 0));

    onPickRef.current(coords, known?.address ?? '', known?.isPlace ? known.name : undefined);
    if (known) return;
    const found = await reverseGeocode(coords.latitude, coords.longitude);
    // The pin may have moved while we were waiting.
    if (found && lookup === lookupRef.current) onPickRef.current(coords, found.address);
  };

  useEffect(() => {
    const start = initial ?? KUALA_LUMPUR;
    const map = createMap(containerRef.current!, [start.latitude, start.longitude], initial ? CLOSE_ZOOM : 12);
    mapRef.current = map;
    if (initial) putMarker(initial);
    map.on('click', (e) => {
      setMessage('');
      placeMarker({ latitude: e.latlng.lat, longitude: e.latlng.wrap().lng }, 17);
    });
    return () => {
      lookupRef.current += 1;
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const runSearch = async (find: typeof searchPlaces, ifItFails: 'manual' | 'failed') => {
    const { signal } = searchAbort.current;
    setSearch({ state: 'searching' });
    try {
      const center = mapRef.current!.getCenter();
      const places = await find(query.trim(), { latitude: center.lat, longitude: center.lng }, signal);
      if (!signal.aborted) setSearch(places.length ? { state: 'found', places } : { state: 'none' });
    } catch (err) {
      if (signal.aborted) return;
      console.warn('Place search failed:', err);
      if (ifItFails === 'manual') photonDown.current = true;
      setSearch({ state: ifItFails });
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    searchAbort.current = controller;
    const ready = query.trim().length >= 3;
    setSearch({ state: ready && photonDown.current ? 'manual' : 'idle' });
    if (!ready || photonDown.current) return () => controller.abort();
    const timer = setTimeout(() => runSearch(searchPlaces, 'manual'), 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSuggestion = (place: PlaceSuggestion) => {
    setQuery('');
    setMessage(t(`Pin diletak di ${place.name}.`, `Pin placed at ${place.name}.`));
    placeMarker({ latitude: place.latitude, longitude: place.longitude }, CLOSE_ZOOM, place);
  };

  const handlePaste = async (text: string) => {
    setPasted(text);
    const paste = ++pasteRef.current;
    const lookup = lookupRef.current;
    let coords = parseLocation(text);
    const link = coords ? null : findMapsLink(text);
    if (link) {
      setMessage(t('Mencari tempat dalam pautan…', 'Finding the place in the link…'));
      coords = await locateMapsLink(link);
      // The text or the pin may have changed while we were waiting.
      if (paste !== pasteRef.current || lookup !== lookupRef.current) return;
    }
    if (coords) {
      setMessage(t('Pin diletak di titik yang tepat.', 'Pin placed at the exact spot.'));
      placeMarker(coords, CLOSE_ZOOM);
    } else if (link) {
      setMessage(t('Tak jumpa tempat dalam pautan tu. Cuba lagi, atau di Google Maps, tekan lama pada kedai itu, kemudian salin koordinatnya.', 'Couldn’t find the place in that link. Try again, or in Google Maps, press and hold on the shop, then copy its coordinates.'));
    } else {
      setMessage(text.trim() ? t('Tampal koordinat macam 3.07200, 101.50800, atau pautan Google Maps.', 'Paste coordinates such as 3.07200, 101.50800, or a Google Maps link.') : '');
    }
  };

  const handleGps = async () => {
    setMessage('');
    try {
      const { accuracy, ...coords } = await getCurrentLocation();
      if (!mapRef.current) return;
      placeMarker(coords, CLOSE_ZOOM);
      if (accuracy) {
        const metres = Math.round(accuracy);
        const found = t(`Lokasi dijumpai, tepat dalam ${metres} m.`, `Found you, accurate to about ${metres} m.`);
        setMessage(metres > 30 ? `${found} ${t('Semak pin sebelum simpan.', 'Check the pin before saving.')}` : found);
      }
    } catch {
      // useGeolocation shows the reason.
    }
  };

  return (
    <div>
      <label htmlFor="place-search" className="label">{t('Cari lokasi', 'Find the location')}</label>
      <input
        id="place-search"
        type="search"
        autoComplete="off"
        placeholder={t('Nama kedai, jalan atau kawasan', 'Shop, street or area')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          if (search.state === 'manual') runSearch(searchPlacesOnce, 'failed');
        }}
        className="field"
      />
      {search.state === 'manual' && (
        <button type="button" onClick={() => runSearch(searchPlacesOnce, 'failed')} className="btn mt-2 w-full">
          {t('Cari', 'Search for')} “{query.trim()}”
        </button>
      )}
      <div role="status">
        {search.state === 'searching' && <p className="mt-1.5 text-sm text-muted">{t('Mencari…', 'Searching…')}</p>}
        {search.state === 'none' && (
          <p className="notice mt-2">{t('Tak jumpa. Tampal lokasi dari Google Maps di bawah, atau tekan pada peta.', 'Not found. Paste the location from Google Maps below, or tap the map.')}</p>
        )}
        {search.state === 'failed' && (
          <p className="notice mt-2">{t('Carian tak dapat digunakan sekarang. Tampal lokasi dari Google Maps di bawah, atau tekan pada peta.', 'Search isn’t available right now. Paste the location from Google Maps below, or tap the map.')}</p>
        )}
      </div>
      {search.state === 'found' && (
        <>
          <ul className="mt-1.5 overflow-hidden rounded-xl border border-line">
            {search.places.map((place) => (
              <li key={`${place.latitude},${place.longitude},${place.name}`} className="border-b border-hairline last:border-0">
                <button
                  type="button"
                  onClick={() => handleSuggestion(place)}
                  className="block min-h-13 w-full px-3.5 py-2.5 text-left -outline-offset-3 hover:bg-soft"
                >
                  <span className="block font-semibold">{place.name}</span>
                  <span className="block text-sm text-muted">{place.address}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-sm text-muted">{t('Hasil daripada data OpenStreetMap', 'Results from OpenStreetMap data')}</p>
        </>
      )}

      <label htmlFor="place-paste" className="label">{t('Atau tampal dari Google Maps', 'Or paste from Google Maps')}</label>
      <input
        id="place-paste"
        autoComplete="off"
        placeholder={t('Pautan atau koordinat', 'Link or coordinates')}
        value={pasted}
        onChange={(e) => handlePaste(e.target.value)}
        className="field"
      />

      <button type="button" onClick={handleGps} disabled={locating} className="btn mt-3">
        {locating ? (
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <LocateFixed className="size-5 text-brand" aria-hidden="true" />
        )}
        {locating ? t('Mencari…', 'Searching…') : t('Guna lokasi aku', 'Use my location')}
      </button>
      <p role="status" className="mt-2 text-sm text-muted empty:hidden">{message}</p>
      {gpsError && <p role="alert" className="error mt-2">{gpsError}</p>}

      <div ref={containerRef} role="region" aria-label={t('Peta untuk meletak pin', 'Map for placing the pin')} className="mt-3 h-80 rounded-2xl" />
      <p className="mt-1.5 text-sm text-muted">
        {placed ? t('Seret pin supaya hujungnya kena pada kedai.', 'Drag the pin so its tip touches the shop.') : t('Tekan peta untuk meletak pin.', 'Tap the map to place the pin.')}
      </p>
    </div>
  );
};
