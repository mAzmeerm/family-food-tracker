import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

// Free, no key and no uptime guarantee. To switch provider, change this and the hosts in firebase.json.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

setWorkerUrl(workerUrl);

export const createStreetLayer = () => maplibreGL({ style: STYLE_URL, attributionControl: false });
