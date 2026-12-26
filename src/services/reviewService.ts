import {
  collection,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  writeBatch,
  FirestoreError,
  SnapshotMetadata,
} from 'firebase/firestore';
import { db } from './firebase';
import { FamilyMember, Review } from '../types';
import { visitMillis } from '../utils/helpers';

const COLLECTION_NAME = 'reviews';

export const subscribeToReviews = (
  onData: (reviews: Review[], metadata: SnapshotMetadata) => void,
  onError: (error: FirestoreError) => void
) =>
  onSnapshot(
    collection(db, COLLECTION_NAME),
    { includeMetadataChanges: true },
    (snapshot) =>
      onData(
        snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data({ serverTimestamps: 'estimate' });
            return {
              id: docSnap.id,
              restaurantId: data.restaurantId,
              memberId: data.memberId,
              memberName: data.memberName,
              rating: Number(data.rating),
              feedback: data.feedback || '',
              visitedAt: data.visitedAt,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
          .sort((a, b) => visitMillis(b) - visitMillis(a)),
        snapshot.metadata
      ),
    onError
  );

const checkRating = (rating: number) => {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('Rating must be between 1 and 5 stars.');
  return rating;
};

/** One visit, everyone's review, saved together. See addRestaurant for why nobody should wait for the promise. */
export const addReviews = (
  restaurantId: string,
  visitedAt: Date,
  entries: { member: FamilyMember; rating: number; feedback: string }[]
): { id: string; saved: Promise<void> } => {
  const batch = writeBatch(db);
  const refs = entries.map(() => doc(collection(db, COLLECTION_NAME)));
  entries.forEach(({ member, rating, feedback }, index) => {
    batch.set(refs[index], {
      restaurantId,
      memberId: member.id,
      memberName: member.name.trim(),
      rating: checkRating(rating),
      feedback: feedback.trim(),
      visitedAt: Timestamp.fromDate(visitedAt),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  // All or nothing, so the first review stands for the whole visit.
  return { id: refs[0].id, saved: batch.commit() };
};

export const updateReview = (
  id: string,
  data: { member: FamilyMember; rating: number; feedback: string; visitedAt?: Date }
): Promise<void> =>
  updateDoc(doc(db, COLLECTION_NAME, id), {
    memberId: data.member.id,
    memberName: data.member.name.trim(),
    rating: checkRating(data.rating),
    feedback: data.feedback.trim(),
    ...(data.visitedAt && { visitedAt: Timestamp.fromDate(data.visitedAt) }),
    updatedAt: serverTimestamp(),
  });

export const deleteReview = (id: string): Promise<void> => deleteDoc(doc(db, COLLECTION_NAME, id));
