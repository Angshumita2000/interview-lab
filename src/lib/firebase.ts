import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

export const app: FirebaseApp | null = firebaseConfigured ? initializeApp(config) : null;
export const auth: Auth | null = app ? getAuth(app) : null;
export const db: Firestore | null = app ? getFirestore(app) : null;

const EMAIL_KEY = 'il.emailForSignIn';

/** URL the sign-in email links back to: the app root on the current host. */
function appUrl(): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return url.toString();
}

export async function sendSignInLink(email: string): Promise<void> {
  if (!auth) throw new Error('Sign-in is not configured.');
  await sendSignInLinkToEmail(auth, email, { url: appUrl(), handleCodeInApp: true });
  localStorage.setItem(EMAIL_KEY, email);
}

/** Completes sign-in if the current URL is an email sign-in link. */
let linkHandled = false;

export async function completeSignInFromLink(): Promise<boolean> {
  if (linkHandled || !auth || !isSignInWithEmailLink(auth, window.location.href)) return false;
  linkHandled = true;
  let email = localStorage.getItem(EMAIL_KEY);
  if (!email) {
    // Link opened on a different device or browser.
    email = window.prompt('Confirm the email address you used to sign in');
  }
  if (!email) return false;
  await signInWithEmailLink(auth, email, window.location.href);
  localStorage.removeItem(EMAIL_KEY);
  window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  return true;
}
