import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  FirestoreError
} from 'firebase/firestore';
import { db } from './firebase';
import { Review } from '../types';
import { toMillis } from '../utils/helpers';

const COLLECTION_NAME = 'reviews';

export const subscribeToReviews = (
  onData: (reviews: Review[]) => void,
  onError: (error: FirestoreError) => void
) =>
  onSnapshot(
    collection(db, COLLECTION_NAME),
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
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      ),
    onError
  );

export const addReview = async (
  reviewData: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Review> => {
  try {
    if (!reviewData.restaurantId) throw new Error('Restaurant ID is required.');
    if (!reviewData.memberId) throw new Error('Reviewer is required.');
    if (!reviewData.memberName) throw new Error('Reviewer name is required.');
    if (!reviewData.rating || reviewData.rating < 1 || reviewData.rating > 5) {
      throw new Error('Rating must be between 1 and 5 stars.');
    }

    const newDoc = {
      restaurantId: reviewData.restaurantId,
      memberId: reviewData.memberId,
      memberName: reviewData.memberName.trim(),
      rating: Math.round(reviewData.rating),
      feedback: (reviewData.feedback || '').trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, COLLECTION_NAME), newDoc);

    return {
      id: docRef.id,
      ...newDoc,
    };
  } catch (error) {
    console.error('Error adding review:', error);
    throw error;
  }
};

export const updateReview = async (
  id: string,
  reviewData: Partial<Omit<Review, 'id' | 'createdAt'>>
): Promise<void> => {
  try {
    const updatePayload: Record<string, any> = {
      updatedAt: serverTimestamp(),
    };

    if (reviewData.memberId) updatePayload.memberId = reviewData.memberId;
    if (reviewData.memberName) updatePayload.memberName = reviewData.memberName.trim();
    if (reviewData.rating !== undefined) {
      if (reviewData.rating < 1 || reviewData.rating > 5) {
        throw new Error('Rating must be between 1 and 5 stars.');
      }
      updatePayload.rating = Math.round(reviewData.rating);
    }
    if (reviewData.feedback !== undefined) {
      updatePayload.feedback = reviewData.feedback.trim();
    }

    const docRef = doc(db, COLLECTION_NAME, id);
    await updateDoc(docRef, updatePayload);
  } catch (error) {
    console.error('Error updating review:', error);
    throw error;
  }
};

export const deleteReview = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    console.error('Error deleting review:', error);
    throw error;
  }
};
