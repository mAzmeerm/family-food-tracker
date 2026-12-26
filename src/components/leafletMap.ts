import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { t } from '../utils/settings';

const ATTRIBUTION =
  '<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** A Leaflet map on OpenFreeMap streets. Pins keep working if the streets cannot load. */
export const createMap = (container: HTMLElement, center: L.LatLngExpression, zoom: number): L.Map => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = L.map(container, {
    center,
    zoom,
    maxZoom: 20,
    zoomAnimation: !calm,
    fadeAnimation: !calm,
    markerZoomAnimation: !calm,
  });
  map.attributionControl.addAttribution(ATTRIBUTION);

  let note: HTMLElement | null = null;
  const showNote = () => {
    note ??= L.DomUtil.create('p', 'map-note', container);
    note.textContent = t('Peta jalan tak dapat dimuatkan. Pin kau masih di tempat yang betul.', 'The street map couldn’t load. Your pins are still in the right place.');
  };

  let removed = false;
  const resizeObserver = new ResizeObserver(() => map.invalidateSize());
  resizeObserver.observe(container);
  map.on('unload', () => {
    removed = true;
    resizeObserver.disconnect();
  });

  import('./streetLayer')
    .then(({ createStreetLayer }) => {
      if (removed) return;
      const layer = createStreetLayer().addTo(map);
      const streets = layer.getMaplibreMap();
      let ready = false;
      streets.on('load', () => {
        ready = true;
        note?.remove();
        note = null;
      });
      streets.on('error', (event) => {
        console.warn('Street map error:', event.error);
        if (!ready) showNote();
      });
    })
    .catch((err) => {
      console.warn('Street map could not start:', err);
      if (!removed) showNote();
    });

  return map;
};

/** The tip of the drawing is exactly the saved point. */
export const pinIcon = (rating?: number | null, selected = false): L.DivIcon =>
  L.divIcon({
    className: 'map-pin',
    iconSize: [40, 53],
    iconAnchor: [20, 52],
    html: `<svg viewBox="-18 -47 36 48" width="40" height="53.33" aria-hidden="true">
      <path d="M0 0C-4-10-16-16-16-29a16 16 0 1 1 32 0C16-16 4-10 0 0z" fill="${selected ? '#2a1710' : '#c23a05'}" stroke="#fff" stroke-width="2"/>
      ${
        rating == null
          ? '<circle cy="-29" r="4.5" fill="#fff"/>'
          : `<text y="-24.5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${rating.toFixed(1)}</text>`
      }
    </svg>`,
  });
