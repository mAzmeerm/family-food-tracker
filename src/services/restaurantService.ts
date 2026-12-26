import {
  collection,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  FirestoreError,
  SnapshotMetadata,
} from "firebase/firestore";
import { db } from "./firebase";
import { Restaurant } from "../types";
import { t } from '../utils/settings';

const COLLECTION_NAME = "restaurants";

type RestaurantData = Pick<Restaurant, "name" | "latitude" | "longitude" | "address" | "photos" | "status">;

/** `metadata.fromCache` is true when Firestore has only this device's saved copy to go on. */
export const subscribeToRestaurants = (
  onData: (restaurants: Restaurant[], metadata: SnapshotMetadata) => void,
  onError: (error: FirestoreError) => void,
) =>
  onSnapshot(
    collection(db, COLLECTION_NAME),
    { includeMetadataChanges: true },
    (snapshot) =>
      onData(
        snapshot.docs.map((docSnap) => {
          const data = docSnap.data({ serverTimestamps: "estimate" });
          const photos: string[] = Array.isArray(data.photos) ? data.photos : [];
          return {
            id: docSnap.id,
            name: data.name || t('Tempat tanpa nama', 'Unnamed place'),
            latitude: Number(data.latitude),
            longitude: Number(data.longitude),
            address: data.address || null,
            status: data.status || null,
            // Older records have one imageUrl instead of a list.
            photos: photos.length || !data.imageUrl ? photos : [data.imageUrl],
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        }),
        snapshot.metadata,
      ),
    onError,
  );

const clean = (data: RestaurantData) => {
  const name = data.name.trim();
  if (!name) throw new Error("Restaurant name is required.");
  if (!Number.isFinite(data.latitude) || !Number.isFinite(data.longitude)) {
    throw new Error("Valid location coordinates (latitude and longitude) are required.");
  }
  return {
    name,
    latitude: data.latitude,
    longitude: data.longitude,
    address: data.address?.trim() || null,
    status: data.status ?? null,
    // The old single photo is already in the list, so it must not come back on its own.
    imageUrl: null,
    photos: data.photos ?? [],
    updatedAt: serverTimestamp(),
  };
};

/**
 * Writes are on this device as soon as these return. `saved` settles when the server answers,
 * which can take hours without a signal, so never make anyone wait for it.
 */
export const addRestaurant = (data: RestaurantData): { id: string; saved: Promise<void> } => {
  const ref = doc(collection(db, COLLECTION_NAME));
  return { id: ref.id, saved: setDoc(ref, { ...clean(data), createdAt: serverTimestamp() }) };
};

export const updateRestaurant = (id: string, data: RestaurantData): Promise<void> =>
  updateDoc(doc(db, COLLECTION_NAME, id), clean(data));

export const deleteRestaurant = (id: string, reviewIds: string[]): Promise<void> => {
  const batch = writeBatch(db);
  for (const reviewId of reviewIds) batch.delete(doc(db, "reviews", reviewId));
  batch.delete(doc(db, COLLECTION_NAME, id));
  return batch.commit();
};
