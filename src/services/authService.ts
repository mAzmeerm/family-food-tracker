import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  AuthError
} from 'firebase/auth';
import { auth, clearLocalData } from './firebase';

export const loginWithEmail = async (email: string, password: string): Promise<User> => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return userCredential.user;
  } catch (error) {
    const authError = error as AuthError;
    let message = 'Tak dapat log masuk. Cuba lagi.';
    if (authError.code === 'auth/user-not-found' || authError.code === 'auth/wrong-password' || authError.code === 'auth/invalid-credential') {
      message = 'Emel atau kata laluan salah.';
    } else if (authError.code === 'auth/invalid-email') {
      message = 'Emel tak sah.';
    } else if (authError.code === 'auth/too-many-requests') {
      message = 'Terlalu banyak cubaan. Cuba lagi nanti.';
    } else if (authError.code === 'auth/operation-not-allowed') {
      message = 'Log masuk emel dimatikan untuk app ini di Firebase.';
    } else if (authError.code === 'auth/network-request-failed') {
      message = 'Tiada sambungan internet. Semak dan cuba lagi.';
    }
    throw new Error(message);
  }
};

export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw new Error('Tak dapat log keluar. Cuba lagi.');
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
