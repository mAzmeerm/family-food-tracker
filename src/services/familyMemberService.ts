import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  FirestoreError,
  SnapshotMetadata
} from 'firebase/firestore';
import { db } from './firebase';
import { FamilyMember } from '../types';

const COLLECTION_NAME = 'family_members';

const DEFAULT_MEMBERS = ['Ayah', 'Ibu', 'Kakak', 'Adik'];

/** Adds the default names once, when the server confirms the list is empty (not when we are offline). */
export const subscribeToFamilyMembers = (
  onData: (members: FamilyMember[], metadata: SnapshotMetadata) => void,
  onError: (error: FirestoreError) => void
) => {
  let seeding = false;
  return onSnapshot(
    query(collection(db, COLLECTION_NAME), orderBy('name', 'asc')),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.empty && !snapshot.metadata.fromCache && !seeding) {
        seeding = true;
        for (const name of DEFAULT_MEMBERS) {
          addFamilyMember(name).saved.catch((error) => console.error('Error seeding family members:', error));
        }
      }
      onData(snapshot.docs.map((docSnap) => ({ id: docSnap.id, name: docSnap.data().name })), snapshot.metadata);
    },
    onError
  );
};

/** See addRestaurant for why nobody should wait for `saved`. */
export const addFamilyMember = (name: string): { member: FamilyMember; saved: Promise<void> } => {
  const trimmedName = name.trim();
  if (!trimmedName) throw new Error('Family member name cannot be empty');
  const ref = doc(collection(db, COLLECTION_NAME));
  return {
    member: { id: ref.id, name: trimmedName },
    saved: setDoc(ref, { name: trimmedName, createdAt: serverTimestamp() }),
  };
};

export const renameFamilyMember = (id: string, name: string): Promise<void> =>
  updateDoc(doc(db, COLLECTION_NAME, id), { name: name.trim() });

export const deleteFamilyMember = (id: string): Promise<void> => deleteDoc(doc(db, COLLECTION_NAME, id));
