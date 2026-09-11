"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  doc,
  updateDoc,
  getDocs,
} from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "./firebase";
import { DEMO_REQUESTS, DEMO_VOLUNTEERS } from "./demo-data";
import type { Application, HelpRequest, ParsedNeed, UserProfile } from "./types";

const REQUESTS_KEY = "skill2help_requests";
const APPS_KEY = "skill2help_applications";

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

export function useHelpRequests() {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const local = readLocal<HelpRequest[]>(REQUESTS_KEY, []);
      setRequests([...local, ...DEMO_REQUESTS]);
      setLoading(false);
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, "requests"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          createdAt:
            typeof data.createdAt === "number"
              ? data.createdAt
              : data.createdAt?.toMillis?.() ?? Date.now(),
        } as HelpRequest;
      });
      setRequests(rows);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const createRequest = useCallback(
    async (
      ngo: UserProfile,
      rawText: string,
      parsed: ParsedNeed,
    ): Promise<HelpRequest> => {
      const base: Omit<HelpRequest, "id"> = {
        ngoId: ngo.uid,
        ngoName: ngo.orgName || ngo.displayName,
        rawText,
        title: parsed.title,
        category: parsed.category,
        requiredSkills: parsed.requiredSkills,
        urgencyLevel: parsed.urgencyLevel,
        location: parsed.location,
        description: parsed.description,
        volunteersNeeded: parsed.volunteersNeeded,
        status: "open",
        createdAt: Date.now(),
      };

      if (!isFirebaseConfigured) {
        const created: HelpRequest = {
          id: `local-${Date.now()}`,
          ...base,
        };
        const local = readLocal<HelpRequest[]>(REQUESTS_KEY, []);
        writeLocal(REQUESTS_KEY, [created, ...local]);
        setRequests((prev) => [created, ...prev]);
        return created;
      }

      const db = getFirebaseDb();
      if (!db) throw new Error("Firestore unavailable");
      const ref = await addDoc(collection(db, "requests"), {
        ...base,
        createdAt: serverTimestamp(),
      });
      return { id: ref.id, ...base };
    },
    [],
  );

  return { requests, loading, createRequest };
}

export function useApplications(filters?: {
  volunteerId?: string;
  ngoId?: string;
  requestId?: string;
}) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      let rows = readLocal<Application[]>(APPS_KEY, []);
      if (filters?.volunteerId)
        rows = rows.filter((a) => a.volunteerId === filters.volunteerId);
      if (filters?.ngoId) rows = rows.filter((a) => a.ngoId === filters.ngoId);
      if (filters?.requestId)
        rows = rows.filter((a) => a.requestId === filters.requestId);
      setApplications(rows);
      setLoading(false);
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      setLoading(false);
      return;
    }

    const constraints = [];
    if (filters?.volunteerId)
      constraints.push(where("volunteerId", "==", filters.volunteerId));
    if (filters?.ngoId) constraints.push(where("ngoId", "==", filters.ngoId));
    if (filters?.requestId)
      constraints.push(where("requestId", "==", filters.requestId));

    const q = query(collection(db, "applications"), ...constraints);
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          createdAt:
            typeof data.createdAt === "number"
              ? data.createdAt
              : data.createdAt?.toMillis?.() ?? Date.now(),
        } as Application;
      });
      setApplications(rows);
      setLoading(false);
    });

    return () => unsub();
  }, [filters?.volunteerId, filters?.ngoId, filters?.requestId]);

  const createApplication = useCallback(
    async (app: Omit<Application, "id" | "createdAt">) => {
      const full: Application = {
        ...app,
        id: `app-${Date.now()}`,
        createdAt: Date.now(),
      };

      if (!isFirebaseConfigured) {
        const local = readLocal<Application[]>(APPS_KEY, []);
        writeLocal(APPS_KEY, [full, ...local]);
        setApplications((prev) => [full, ...prev]);
        return full;
      }

      const db = getFirebaseDb();
      if (!db) throw new Error("Firestore unavailable");
      const ref = await addDoc(collection(db, "applications"), {
        ...app,
        createdAt: serverTimestamp(),
      });
      return { ...full, id: ref.id };
    },
    [],
  );

  const updateApplicationStatus = useCallback(
    async (id: string, status: Application["status"]) => {
      if (!isFirebaseConfigured) {
        const local = readLocal<Application[]>(APPS_KEY, []);
        const next = local.map((a) => (a.id === id ? { ...a, status } : a));
        writeLocal(APPS_KEY, next);
        setApplications((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status } : a)),
        );
        return;
      }
      const db = getFirebaseDb();
      if (!db) return;
      await updateDoc(doc(db, "applications", id), { status });
    },
    [],
  );

  return {
    applications,
    loading,
    createApplication,
    updateApplicationStatus,
  };
}

export async function fetchVolunteerCandidates(): Promise<UserProfile[]> {
  if (!isFirebaseConfigured) return DEMO_VOLUNTEERS;
  const db = getFirebaseDb();
  if (!db) return DEMO_VOLUNTEERS;
  const snap = await getDocs(
    query(collection(db, "users"), where("role", "==", "volunteer")),
  );
  return snap.docs.map((d) => d.data() as UserProfile);
}
