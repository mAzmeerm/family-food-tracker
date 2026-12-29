import { LocationCoordinates } from "../types";
import { parseLocation } from "../utils/helpers";

export interface ReverseGeocodeResult {
  address: string;
  city?: string;
  state?: string;
  road?: string;
  country?: string;
}

export const reverseGeocode = async (
  latitude: number,
  longitude: number,
): Promise<ReverseGeocodeResult | null> => {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        `Reverse geocoding failed with status: ${response.status}`,
      );
    }

    const data = await response.json();

    if (!data || !data.address) {
      return null;
    }

    const addr = data.address;
    const road = addr.road || addr.pedestrian || addr.street || "";
    const suburb = addr.suburb || addr.neighbourhood || addr.quarter || "";
    const city =
      addr.city ||
      addr.town ||
      addr.municipality ||
      addr.village ||
      addr.county ||
      "";
    const state = addr.state || "";
    const country = addr.country || "";

    // Build readable concise Malaysian / international style address
    const parts = [road, suburb, city, state, country].filter(Boolean);
    const readableAddress =
      parts.length > 0
        ? parts.join(", ")
        : data.display_name ||
          `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    return {
      address: readableAddress,
      city,
      state,
      road,
      country,
    };
  } catch (error) {
    console.warn("Reverse geocoding error:", error);
    return null;
  }
};

/** The exact pin behind a Google Maps link that has no coordinates in it. See api/maps-link.ts. */
export const locateMapsLink = async (
  link: string,
): Promise<LocationCoordinates | null> => {
  try {
    const response = await fetch(
      `/api/maps-link?${new URLSearchParams({ link })}`,
      { signal: AbortSignal.timeout(12000) },
    );
    if (!response.ok) {
      throw new Error(`Maps link failed with status: ${response.status}`);
    }
    return parseLocation((await response.json()).location);
  } catch (error) {
    console.warn("Maps link error:", error);
    return null;
  }
};

export interface PlaceSuggestion extends LocationCoordinates {
  name: string;
  address: string;
  /** False for streets and areas, whose name is not a restaurant name. */
  isPlace: boolean;
}

const PLACE_TYPES = ["amenity", "shop", "tourism"];

/** Suggestions from Photon (OpenStreetMap data, no key). Throws when the service cannot be reached. */
export const searchPlaces = async (
  query: string,
  near: LocationCoordinates,
  signal: AbortSignal,
): Promise<PlaceSuggestion[]> => {
  const params = new URLSearchParams({
    q: query,
    limit: "15",
    lat: String(near.latitude),
    lon: String(near.longitude),
    bbox: "99.5,0.8,119.4,7.5", // Malaysia
  });
  // When Photon refuses a visitor it can also leave the request hanging.
  const response = await Promise.race([
    fetch(`https://photon.komoot.io/api/?${params}`, { signal }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Place search timed out")), 5000),
    ),
  ]);
  if (!response.ok) {
    throw new Error(`Place search failed with status: ${response.status}`);
  }

  const data = await response.json();
  return (data.features as any[])
    .filter(({ properties }) => properties.countrycode === "MY")
    .slice(0, 5)
    .map(({ properties: p, geometry }) => {
      const street = [p.housenumber, p.street].filter(Boolean).join(" ");
      const name = p.name || street;
      const parts = [street, p.district, p.city, p.state].filter(
        (part) => part && part !== name,
      );
      const isPlace = PLACE_TYPES.includes(p.osm_key);
      return {
        name,
        address: [...new Set(isPlace ? parts : [name, ...parts])].join(", "),
        isPlace,
        latitude: geometry.coordinates[1],
        longitude: geometry.coordinates[0],
      };
    });
};

/**
 * Backup search for when Photon is unavailable. Only call this when the person presses Search:
 * Nominatim's usage policy forbids searching as they type.
 */
export const searchPlacesOnce = async (
  query: string,
  near: LocationCoordinates,
  signal: AbortSignal,
): Promise<PlaceSuggestion[]> => {
  const { latitude: lat, longitude: lon } = near;
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "5",
    countrycodes: "my",
    viewbox: [lon - 0.5, lat - 0.5, lon + 0.5, lat + 0.5].join(","), // prefer nearby
  });
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`Backup search failed with status: ${response.status}`);
  }

  return ((await response.json()) as any[]).map((place) => {
    const a = place.address ?? {};
    const street = [a.house_number, a.road].filter(Boolean).join(" ");
    const name = place.name || street || place.display_name.split(",")[0];
    const parts = [street, a.suburb, a.city || a.town || a.village, a.state].filter(
      (part) => part && part !== name,
    );
    const isPlace = PLACE_TYPES.includes(place.category);
    return {
      name,
      address: [...new Set(isPlace ? parts : [name, ...parts])].join(", "),
      isPlace,
      latitude: Number(place.lat),
      longitude: Number(place.lon),
    };
  });
};
