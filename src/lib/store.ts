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
  writeBatch,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./firebase";
import { DEMO_NGOS, DEMO_REQUESTS, DEMO_VOLUNTEERS } from "./demo-data";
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

function dedupeById<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (!row.id || seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
}

function dedupeVolunteers(rows: UserProfile[]): UserProfile[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = row.uid || row.email;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function useHelpRequests() {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const local = readLocal<HelpRequest[]>(REQUESTS_KEY, []);
      const demoIds = new Set(DEMO_REQUESTS.map((r) => r.id));
      const localOnly = local.filter((r) => !demoIds.has(r.id));
      setRequests(dedupeById([...localOnly, ...DEMO_REQUESTS]));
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
      setRequests(dedupeById(rows));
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
        writeLocal(REQUESTS_KEY, dedupeById([created, ...local]));
        setRequests((prev) => dedupeById([created, ...prev]));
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
      let rows = dedupeById(readLocal<Application[]>(APPS_KEY, []));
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
      setApplications(dedupeById(rows));
      setLoading(false);
    });

    return () => unsub();
  }, [filters?.volunteerId, filters?.ngoId, filters?.requestId]);

  const createApplication = useCallback(
    async (app: Omit<Application, "id" | "createdAt">) => {
      const isActive = (a: Application) => a.status !== "rejected";

      if (!isFirebaseConfigured) {
        const local = readLocal<Application[]>(APPS_KEY, []);
        const existing = local.find(
          (a) =>
            a.requestId === app.requestId &&
            a.volunteerId === app.volunteerId &&
            isActive(a),
        );
        if (existing) return existing;

        const full: Application = {
          ...app,
          id: `app-${Date.now()}`,
          createdAt: Date.now(),
        };
        writeLocal(APPS_KEY, dedupeById([full, ...local]));
        setApplications((prev) => dedupeById([full, ...prev]));
        return full;
      }

      const db = getFirebaseDb();
      if (!db) throw new Error("Firestore unavailable");

      try {
        const existingSnap = await getDocs(
          query(
            collection(db, "applications"),
            where("volunteerId", "==", app.volunteerId),
          ),
        );
        const existing = existingSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as Application)
          .find(
            (a) => a.requestId === app.requestId && isActive(a),
          );
        if (existing) return existing;
      } catch {
        // Continue without pre-check if rules/index block the query
      }

      const ref = await addDoc(collection(db, "applications"), {
        ...app,
        createdAt: serverTimestamp(),
      });
      return {
        ...app,
        id: ref.id,
        createdAt: Date.now(),
      };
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
  return dedupeVolunteers(
    snap.docs.map((d) => {
      const data = d.data() as UserProfile;
      return { ...data, uid: data.uid || d.id };
    }),
  );
}

export async function fetchNgoProfiles(): Promise<UserProfile[]> {
  if (!isFirebaseConfigured) return DEMO_NGOS;
  const db = getFirebaseDb();
  if (!db) return DEMO_NGOS;
  const snap = await getDocs(
    query(collection(db, "users"), where("role", "==", "ngo")),
  );
  const rows = snap.docs.map((d) => {
    const data = d.data() as UserProfile;
    return { ...data, uid: data.uid || d.id };
  });
  return rows.length > 0 ? dedupeVolunteers(rows) : DEMO_NGOS;
}

function normalizeKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Remove duplicate requests owned by this NGO (keeps newest per title+location). */
export async function cleanupDuplicateRequests(ngoId: string) {
  if (!isFirebaseConfigured) {
    const local = readLocal<HelpRequest[]>(REQUESTS_KEY, []);
    const seen = new Map<string, HelpRequest>();
    const kept: HelpRequest[] = [];
    for (const row of [...local].sort((a, b) => b.createdAt - a.createdAt)) {
      if (row.ngoId !== ngoId) {
        kept.push(row);
        continue;
      }
      const key = `${normalizeKey(row.title)}|${normalizeKey(row.location)}`;
      if (seen.has(key)) continue;
      seen.set(key, row);
      kept.push(row);
    }
    const removed = local.length - kept.length;
    writeLocal(REQUESTS_KEY, kept);
    return removed;
  }

  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) throw new Error("Sign in required for cleanup");

  const snap = await getDocs(
    query(collection(db, "requests"), where("ngoId", "==", ngoId)),
  );
  const rows = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      ...data,
      createdAt:
        typeof data.createdAt === "number"
          ? data.createdAt
          : data.createdAt?.toMillis?.() ?? 0,
    } as HelpRequest;
  });

  const sorted = [...rows].sort((a, b) => b.createdAt - a.createdAt);
  const keep = new Set<string>();
  const remove: string[] = [];
  for (const row of sorted) {
    const key = `${normalizeKey(row.title)}|${normalizeKey(row.location)}`;
    if (keep.has(key)) remove.push(row.id);
    else keep.add(key);
  }

  for (let i = 0; i < remove.length; i += 400) {
    const batch = writeBatch(db);
    for (const id of remove.slice(i, i + 400)) {
      batch.delete(doc(db, "requests", id));
    }
    await batch.commit();
  }
  return remove.length;
}

/** Remove duplicate applications (same request + volunteer). Keeps accepted > invited > pending. */
export async function cleanupDuplicateApplications(filters: {
  ngoId?: string;
  volunteerId?: string;
}) {
  if (!isFirebaseConfigured) {
    const local = readLocal<Application[]>(APPS_KEY, []);
    const rank = { accepted: 3, invited: 2, pending: 1, rejected: 0 };
    const best = new Map<string, Application>();
    for (const row of local) {
      if (filters.ngoId && row.ngoId !== filters.ngoId) continue;
      if (filters.volunteerId && row.volunteerId !== filters.volunteerId)
        continue;
      const key = `${row.requestId}|${row.volunteerId}`;
      const existing = best.get(key);
      if (!existing || rank[row.status] > rank[existing.status]) {
        best.set(key, row);
      }
    }
    const bestIds = new Set([...best.values()].map((a) => a.id));
    const kept = local.filter((row) => {
      if (filters.ngoId && row.ngoId !== filters.ngoId) return true;
      if (filters.volunteerId && row.volunteerId !== filters.volunteerId)
        return true;
      return bestIds.has(row.id);
    });
    const removed = local.length - kept.length;
    writeLocal(APPS_KEY, kept);
    return removed;
  }

  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) throw new Error("Sign in required for cleanup");

  const constraints = [];
  if (filters.ngoId) constraints.push(where("ngoId", "==", filters.ngoId));
  if (filters.volunteerId)
    constraints.push(where("volunteerId", "==", filters.volunteerId));

  const snap = await getDocs(query(collection(db, "applications"), ...constraints));
  const rows = snap.docs.map(
    (d) => ({ id: d.id, ...d.data() }) as Application,
  );

  const rank = { accepted: 3, invited: 2, pending: 1, rejected: 0 };
  const best = new Map<string, Application>();
  for (const row of rows) {
    const key = `${row.requestId}|${row.volunteerId}`;
    const existing = best.get(key);
    if (!existing || rank[row.status] > rank[existing.status]) {
      best.set(key, row);
    }
  }
  const bestIds = new Set([...best.values()].map((a) => a.id));
  const remove = rows.filter((r) => !bestIds.has(r.id)).map((r) => r.id);

  for (let i = 0; i < remove.length; i += 400) {
    const batch = writeBatch(db);
    for (const id of remove.slice(i, i + 400)) {
      batch.delete(doc(db, "applications", id));
    }
    await batch.commit();
  }
  return remove.length;
}
