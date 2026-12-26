import { initializeApp, getApps, getApp } from 'firebase/app';
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
} from 'firebase/firestore';
import { clearDrafts } from '../utils/drafts';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const missingConfig = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingConfig.length > 0) {
  throw new Error(
    `Missing Firebase environment variables: ${missingConfig.join(', ')}. Copy .env.example to .env and fill in your Firebase Web App config.`
  );
}

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// initializeAuth instead of getAuth: leaves out the popup sign-in code, which loads Google scripts.
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});

// Use the default Firestore database for a normal Firebase project.
// If you intentionally created a named database, set VITE_FIREBASE_FIRESTORE_DATABASE_ID.
export const db = initializeFirestore(
  app,
  { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
  import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || '(default)'
);

/** Removes the family's data from this device. Firestore is unusable afterwards, so reload the page. */
export const clearLocalData = async (): Promise<void> => {
  clearDrafts();
  await terminate(db);
  await clearIndexedDbPersistence(db);
};
