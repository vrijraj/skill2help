import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim(),
};

function looksLikePlaceholder(value?: string) {
  if (!value) return true;
  const v = value.toLowerCase();
  return (
    v.includes("your_") ||
    v.includes("your-") ||
    v === "xxxxxxxx" ||
    v.startsWith("paste_")
  );
}

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !looksLikePlaceholder(firebaseConfig.apiKey) &&
    !looksLikePlaceholder(firebaseConfig.projectId),
);

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;

export function getFirebaseApp() {
  if (!isFirebaseConfigured) return undefined;
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return app;
}

export function getFirebaseAuth() {
  if (!isFirebaseConfigured) return undefined;
  if (!auth) {
    const firebaseApp = getFirebaseApp();
    if (!firebaseApp) return undefined;
    auth = getAuth(firebaseApp);
  }
  return auth;
}

export function getFirebaseDb() {
  if (!isFirebaseConfigured) return undefined;
  if (!db) {
    const firebaseApp = getFirebaseApp();
    if (!firebaseApp) return undefined;
    db = getFirestore(firebaseApp);
  }
  return db;
}

export function getFirebaseConfigSummary() {
  return {
    configured: isFirebaseConfigured,
    projectId: isFirebaseConfigured ? firebaseConfig.projectId : null,
  };
}
