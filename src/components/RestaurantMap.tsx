import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Restaurant } from '../types';
import { createMap, pinIcon } from './leafletMap';
import { t } from '../utils/settings';

interface RestaurantMapProps {
  restaurants: Restaurant[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
}

const MALAYSIA: L.LatLngTuple = [3.139, 101.6869];

export const RestaurantMap: React.FC<RestaurantMapProps> = ({ restaurants, selectedId, onSelect, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinsRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const embedded = !onSelect;

  useEffect(() => {
    const map = createMap(containerRef.current!, MALAYSIA, 13);
    if (embedded) {
      // Inside a scrolling page the map must not swallow the scroll.
      map.scrollWheelZoom.disable();
      if (L.Browser.mobile) map.dragging.disable();
    }
    mapRef.current = map;
    pinsRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [embedded]);

  const placed = restaurants.filter((r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude));

  useEffect(() => {
    const pins = pinsRef.current!;
    pins.clearLayers();
    for (const place of placed) {
      const selected = place.id === selectedId;
      L.marker([place.latitude, place.longitude], {
        icon: pinIcon(place.averageRating, selected),
        // Leaflet sets these as plain attributes, never as HTML.
        title: place.name,
        alt: place.name,
        interactive: !embedded,
        keyboard: !embedded,
        zIndexOffset: selected ? 1000 : 0,
      })
        .on('click', () => onSelectRef.current?.(place.id))
        .addTo(pins);
    }
  }, [restaurants, selectedId, embedded]);

  // Move the view only when the places or the selection change, not on every live update.
  const viewKey = placed.map((r) => `${r.id}:${r.latitude},${r.longitude}`).sort().join('|');
  useEffect(() => {
    const map = mapRef.current!;
    const selected = placed.find((r) => r.id === selectedId);
    if (selected) {
      map.setView([selected.latitude, selected.longitude], Math.max(map.getZoom(), 17));
    } else if (placed.length === 1) {
      map.setView([placed[0].latitude, placed[0].longitude], 17);
    } else if (placed.length) {
      map.fitBounds(L.latLngBounds(placed.map((r) => [r.latitude, r.longitude])), {
        paddingTopLeft: [40, 70],
        paddingBottomRight: [40, 30],
        maxZoom: 16,
      });
    }
  }, [viewKey, selectedId, embedded]);

  return <div ref={containerRef} className={className} role="region" aria-label={t('Peta', 'Map')} />;
};
