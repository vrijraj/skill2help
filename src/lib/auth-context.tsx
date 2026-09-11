"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./firebase";
import type { UserProfile, UserRole } from "./types";

const DEMO_KEY = "skill2help_demo_user";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isDemo: boolean;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (
    email: string,
    password: string,
    displayName: string,
    role: UserRole,
  ) => Promise<void>;
  signInGoogle: (role: UserRole) => Promise<void>;
  demoSignIn: (role: UserRole, displayName?: string) => void;
  updateLocalProfile: (patch: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readDemoUser(): UserProfile | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(DEMO_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

function writeDemoUser(profile: UserProfile | null) {
  if (typeof window === "undefined") return;
  if (!profile) localStorage.removeItem(DEMO_KEY);
  else localStorage.setItem(DEMO_KEY, JSON.stringify(profile));
}

/** Firestore rejects `undefined` field values — strip them before writes. */
function toFirestoreData<T extends Record<string, unknown>>(data: T) {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as T;
}

function buildProfile(input: {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string | null;
  onboarded?: boolean;
  orgName?: string;
  skills?: string[];
  location?: string;
  availability?: string;
  bio?: string;
}): UserProfile {
  const profile: UserProfile = {
    uid: input.uid,
    email: input.email,
    displayName: input.displayName,
    role: input.role,
    createdAt: Date.now(),
    onboarded: input.onboarded ?? input.role === "ngo",
  };

  if (input.photoURL) profile.photoURL = input.photoURL;
  if (input.role === "ngo") {
    profile.orgName = input.orgName ?? input.displayName;
  } else {
    profile.skills = input.skills ?? [];
    if (input.location) profile.location = input.location;
    if (input.availability) profile.availability = input.availability;
    if (input.bio) profile.bio = input.bio;
  }

  return profile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const isDemo = !isFirebaseConfigured;

  useEffect(() => {
    if (isDemo) {
      setProfile(readDemoUser());
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }
      const db = getFirebaseDb();
      if (!db) {
        setLoading(false);
        return;
      }
      const snap = await getDoc(doc(db, "users", firebaseUser.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        setProfile(
          buildProfile({
            uid: firebaseUser.uid,
            email: firebaseUser.email ?? "",
            displayName: firebaseUser.displayName ?? "User",
            role: "volunteer",
            photoURL: firebaseUser.photoURL,
            onboarded: false,
          }),
        );
      }
      setLoading(false);
    });

    return () => unsub();
  }, [isDemo]);

  const persistProfile = useCallback(
    async (next: UserProfile) => {
      setProfile(next);
      if (isDemo) {
        writeDemoUser(next);
        return;
      }
      const db = getFirebaseDb();
      if (!db) return;
      await setDoc(
        doc(db, "users", next.uid),
        toFirestoreData({ ...next }),
        { merge: true },
      );
    },
    [isDemo],
  );

  const signUpEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      role: UserRole,
    ) => {
      if (isDemo) {
        const demo = buildProfile({
          uid: `demo-${role}-${Date.now()}`,
          email,
          displayName,
          role,
        });
        writeDemoUser(demo);
        setProfile(demo);
        return;
      }
      const auth = getFirebaseAuth();
      if (!auth) throw new Error("Firebase Auth not configured");
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      const next = buildProfile({
        uid: cred.user.uid,
        email,
        displayName,
        role,
      });
      await persistProfile(next);
    },
    [isDemo, persistProfile],
  );

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      if (isDemo) {
        const existing = readDemoUser();
        if (existing && existing.email === email) {
          setProfile(existing);
          return;
        }
        throw new Error("No demo account found. Use Sign up or Try demo.");
      }
      const auth = getFirebaseAuth();
      if (!auth) throw new Error("Firebase Auth not configured");
      await signInWithEmailAndPassword(auth, email, password);
    },
    [isDemo],
  );

  const signInGoogle = useCallback(
    async (role: UserRole) => {
      if (isDemo) {
        const demo = buildProfile({
          uid: `demo-google-${role}`,
          email: `${role}@demo.skill2help.app`,
          displayName: role === "ngo" ? "Demo NGO" : "Demo Volunteer",
          role,
          orgName: role === "ngo" ? "Demo NGO Org" : undefined,
          skills:
            role === "volunteer"
              ? ["Teaching", "English", "React", "First Aid"]
              : undefined,
          location: role === "volunteer" ? "Mumbai" : undefined,
          availability: role === "volunteer" ? "Weekends" : undefined,
        });
        writeDemoUser(demo);
        setProfile(demo);
        return;
      }
      const auth = getFirebaseAuth();
      if (!auth) throw new Error("Firebase Auth not configured");
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const db = getFirebaseDb();
      if (!db) return;
      const ref = doc(db, "users", cred.user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await persistProfile(
          buildProfile({
            uid: cred.user.uid,
            email: cred.user.email ?? "",
            displayName: cred.user.displayName ?? "User",
            role,
            photoURL: cred.user.photoURL,
            orgName:
              role === "ngo" ? cred.user.displayName ?? "NGO" : undefined,
          }),
        );
      }
    },
    [isDemo, persistProfile],
  );

  const demoSignIn = useCallback((role: UserRole, displayName?: string) => {
    const demo: UserProfile = {
      uid: `demo-${role}`,
      email: `${role}@demo.skill2help.app`,
      displayName:
        displayName ?? (role === "ngo" ? "Bright Futures Trust" : "Aisha Khan"),
      role,
      createdAt: Date.now(),
      onboarded: true,
      orgName: role === "ngo" ? "Bright Futures Trust" : undefined,
      skills:
        role === "volunteer"
          ? ["Teaching", "English", "Childcare", "Public Speaking"]
          : undefined,
      location: role === "volunteer" ? "Mumbai" : "Mumbai",
      availability: role === "volunteer" ? "Weekends" : undefined,
      bio:
        role === "volunteer"
          ? "Educator who loves weekend community teaching."
          : undefined,
    };
    writeDemoUser(demo);
    setProfile(demo);
  }, []);

  const updateLocalProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!profile) return;
      await persistProfile(
        toFirestoreData({ ...profile, ...patch }) as UserProfile,
      );
    },
    [persistProfile, profile],
  );

  const logout = useCallback(async () => {
    if (isDemo) {
      writeDemoUser(null);
      setProfile(null);
      return;
    }
    const auth = getFirebaseAuth();
    if (auth) await signOut(auth);
    setProfile(null);
    setUser(null);
  }, [isDemo]);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      isDemo,
      signInEmail,
      signUpEmail,
      signInGoogle,
      demoSignIn,
      updateLocalProfile,
      logout,
    }),
    [
      user,
      profile,
      loading,
      isDemo,
      signInEmail,
      signUpEmail,
      signInGoogle,
      demoSignIn,
      updateLocalProfile,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
