/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot, query, orderBy, limit, deleteDoc, writeBatch, getDocs } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
export const db = getFirestore(app);

const provider = new GoogleAuthProvider();
// Required Scope for Google Sheets
provider.addScope('https://www.googleapis.com/auth/spreadsheets');

let isSigningIn = false;
let cachedAccessToken: string | null = localStorage.getItem('ap_google_oauth_token');

// Firestore Error handler schema matching SKILL guidelines
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Config synchronization
export const saveSharedConfig = async (spreadsheetUrl: string, sheetTabName: string, accessToken: string) => {
  const path = 'config/sharesheet';
  try {
    await setDoc(doc(db, 'config', 'sharesheet'), {
      spreadsheetUrl,
      sheetTabName,
      accessToken,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.warn('Firestore offline (could not save configuration):', error);
  }
};

export const getSharedConfig = async () => {
  const path = 'config/sharesheet';
  try {
    const snap = await getDoc(doc(db, 'config', 'sharesheet'));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    console.warn('Firestore offline (could not get configuration):', error);
    return null;
  }
};

// Real-time synchronization of winners
export const saveWinnerToFirestore = async (winner: any) => {
  const path = `winners/${winner.id}`;
  try {
    await setDoc(doc(db, 'winners', winner.id), {
      ...winner,
      createdAt: new Date().toISOString()
    });
  } catch (error) {
    console.warn('Firestore offline (could not save winner):', error);
  }
};

export const listenToWinners = (onUpdate: (winners: any[]) => void) => {
  const q = query(collection(db, 'winners'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(q, (snapshot) => {
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data());
    });
    onUpdate(list);
  }, (error) => {
    console.warn('Firestore offline (winners snapshot subscription failed):', error);
  });
};

// Initialize auth state listener. Call this on app load.
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      const persistedToken = localStorage.getItem('ap_google_oauth_token');
      if (persistedToken) {
        cachedAccessToken = persistedToken;
        if (onAuthSuccess) onAuthSuccess(user, persistedToken);
      } else if (cachedAccessToken) {
        localStorage.setItem('ap_google_oauth_token', cachedAccessToken);
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      localStorage.removeItem('ap_google_oauth_token');
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Must be called from a button click or user interaction
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Google Auth');
    }

    cachedAccessToken = credential.accessToken;
    localStorage.setItem('ap_google_oauth_token', cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken || localStorage.getItem('ap_google_oauth_token');
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
  localStorage.removeItem('ap_google_oauth_token');
};

export const clearWinnersFromFirestore = async () => {
  try {
    const qSnapshot = await getDocs(collection(db, 'winners'));
    const batch = writeBatch(db);
    qSnapshot.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
    console.log('Cleared all winners from Firestore successfully');
  } catch (error) {
    console.warn('Silent fallback clearing winners on firestore:', error);
  }
};

