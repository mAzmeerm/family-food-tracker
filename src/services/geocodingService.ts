import { LocationCoordinates } from "../types";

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

export interface PlaceSuggestion extends LocationCoordinates {
  name: string;
  address: string;
  /** False for streets and areas, whose name is not a restaurant name. */
  isPlace: boolean;
}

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
  const response = await fetch(`https://photon.komoot.io/api/?${params}`, {
    signal,
  });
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
      const isPlace = ["amenity", "shop", "tourism"].includes(p.osm_key);
      return {
        name,
        address: [...new Set(isPlace ? parts : [name, ...parts])].join(", "),
        isPlace,
        latitude: geometry.coordinates[1],
        longitude: geometry.coordinates[0],
      };
    });
};
