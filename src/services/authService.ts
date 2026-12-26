import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  AuthError
} from 'firebase/auth';
import { auth, clearLocalData } from './firebase';
import { t } from '../utils/settings';

export const loginWithEmail = async (email: string, password: string): Promise<User> => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return userCredential.user;
  } catch (error) {
    const authError = error as AuthError;
    let message = t('Tak dapat log masuk. Cuba lagi.', 'Couldn’t sign in. Try again.');
    if (authError.code === 'auth/user-not-found' || authError.code === 'auth/wrong-password' || authError.code === 'auth/invalid-credential') {
      message = t('Emel atau kata laluan salah.', 'Wrong email or password.');
    } else if (authError.code === 'auth/invalid-email') {
      message = t('Emel tak sah.', 'That email isn’t valid.');
    } else if (authError.code === 'auth/too-many-requests') {
      message = t('Terlalu banyak cubaan. Cuba lagi nanti.', 'Too many tries. Try again later.');
    } else if (authError.code === 'auth/operation-not-allowed') {
      message = t('Log masuk emel dimatikan untuk app ini di Firebase.', 'Email sign-in is turned off for this app in Firebase.');
    } else if (authError.code === 'auth/network-request-failed') {
      message = t('Tiada sambungan internet. Semak dan cuba lagi.', 'No internet connection. Check it and try again.');
    }
    throw new Error(message);
  }
};

export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw new Error(t('Tak dapat log keluar. Cuba lagi.', 'Couldn’t log out. Try again.'));
  }

  try {
    await clearLocalData();
  } catch (error) {
    // Fails while the app is open in another tab.
    console.warn('Could not clear saved data on this device:', error);
  }
  window.location.assign('/login');
};

export const subscribeToAuthChanges = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
