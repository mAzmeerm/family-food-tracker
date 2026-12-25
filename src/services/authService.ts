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
    let message = 'Failed to sign in. Please check your credentials.';
    if (authError.code === 'auth/user-not-found' || authError.code === 'auth/wrong-password' || authError.code === 'auth/invalid-credential') {
      message = 'Invalid email or password.';
    } else if (authError.code === 'auth/invalid-email') {
      message = 'Please enter a valid email address.';
    } else if (authError.code === 'auth/too-many-requests') {
      message = 'Too many failed login attempts. Please try again later.';
    } else if (authError.code === 'auth/operation-not-allowed') {
      message = 'Email sign-in is turned off for this app in Firebase.';
    } else if (authError.message) {
      message = authError.message;
    }
    throw new Error(message);
  }
};

export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw new Error('Failed to sign out. Please try again.');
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
