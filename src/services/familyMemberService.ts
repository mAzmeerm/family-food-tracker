import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  FirestoreError
} from 'firebase/firestore';
import { db } from './firebase';
import { FamilyMember } from '../types';

const COLLECTION_NAME = 'family_members';

const DEFAULT_MEMBERS = ['Abang Amin', 'Aiman', 'Mak', 'Bapak'];

/** Adds the default names once, when the server confirms the list is empty (not when we are offline). */
export const subscribeToFamilyMembers = (
  onData: (members: FamilyMember[]) => void,
  onError: (error: FirestoreError) => void
) => {
  let seeding = false;
  return onSnapshot(
    query(collection(db, COLLECTION_NAME), orderBy('name', 'asc')),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.empty && !snapshot.metadata.fromCache && !seeding) {
        seeding = true;
        seedDefaultFamilyMembers();
      }
      onData(snapshot.docs.map((docSnap) => ({ id: docSnap.id, name: docSnap.data().name })));
    },
    onError
  );
};

export const addFamilyMember = async (name: string): Promise<FamilyMember> => {
  try {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Family member name cannot be empty');
    }

    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      name: trimmedName,
      createdAt: serverTimestamp(),
    });

    return {
      id: docRef.id,
      name: trimmedName,
    };
  } catch (error) {
    console.error('Error adding family member:', error);
    throw error;
  }
};

export const deleteFamilyMember = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    console.error('Error deleting family member:', error);
    throw error;
  }
};

const seedDefaultFamilyMembers = async (): Promise<void> => {
  try {
    for (const name of DEFAULT_MEMBERS) await addFamilyMember(name);
  } catch (error) {
    console.error('Error seeding family members:', error);
  }
};
