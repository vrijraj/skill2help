"use client";

import { useCallback, useEffect, useState } from "react";
import type { HelpRequest, MatchResult, UserProfile } from "@/lib/types";
import { computeMatchScore } from "@/lib/demo-data";

type MatchRow = MatchResult & { reason?: string };

export function useVolunteerGeminiMatches(
  volunteer: UserProfile | null | undefined,
  requests: HelpRequest[],
) {
  const [matches, setMatches] = useState<Record<string, MatchRow>>({});
  const [source, setSource] = useState<"gemini" | "heuristic" | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!volunteer || volunteer.role !== "volunteer" || requests.length === 0) {
      setMatches({});
      return;
    }

    let cancelled = false;
    const open = requests.filter((r) => r.status === "open");

    // Instant local scores, then upgrade with Gemini
    const local: Record<string, MatchRow> = {};
    for (const r of open) {
      local[r.id] = {
        ...computeMatchScore(volunteer, r),
        requestId: r.id,
        volunteerId: volunteer.uid,
      };
    }
    setMatches(local);

    async function run() {
      setLoading(true);
      try {
        const res = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "volunteer-to-requests",
            volunteer: {
              uid: volunteer!.uid,
              displayName: volunteer!.displayName,
              skills: volunteer!.skills ?? [],
              location: volunteer!.location,
              availability: volunteer!.availability,
              bio: volunteer!.bio,
            },
            requests: open.map((r) => ({
              id: r.id,
              title: r.title,
              category: r.category,
              requiredSkills: r.requiredSkills,
              location: r.location,
              description: r.description,
              urgencyLevel: r.urgencyLevel,
            })),
          }),
        });
        const data = await res.json();
        if (cancelled || !res.ok) return;
        const next: Record<string, MatchRow> = { ...local };
        for (const row of data.matches ?? []) {
          next[row.requestId] = row;
        }
        setMatches(next);
        setSource(data.source === "gemini" ? "gemini" : "heuristic");
      } catch {
        if (!cancelled) setSource("heuristic");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [volunteer, requests]);

  const scoreFor = useCallback(
    (requestId: string) => matches[requestId]?.score,
    [matches],
  );

  return { matches, scoreFor, source, loading };
}

export function useRequestGeminiMatches(
  request: HelpRequest | null | undefined,
  volunteers: UserProfile[],
) {
  const [matches, setMatches] = useState<Record<string, MatchRow>>({});
  const [source, setSource] = useState<"gemini" | "heuristic" | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!request || volunteers.length === 0) {
      setMatches({});
      return;
    }

    let cancelled = false;
    const local: Record<string, MatchRow> = {};
    for (const v of volunteers) {
      local[v.uid] = {
        ...computeMatchScore(v, request),
        requestId: request.id,
        volunteerId: v.uid,
      };
    }
    setMatches(local);

    async function run() {
      setLoading(true);
      try {
        const res = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "request-to-volunteers",
            request: {
              id: request!.id,
              title: request!.title,
              category: request!.category,
              requiredSkills: request!.requiredSkills,
              location: request!.location,
              description: request!.description,
              urgencyLevel: request!.urgencyLevel,
            },
            volunteers: volunteers.map((v) => ({
              uid: v.uid,
              displayName: v.displayName,
              skills: v.skills ?? [],
              location: v.location,
              availability: v.availability,
              bio: v.bio,
            })),
          }),
        });
        const data = await res.json();
        if (cancelled || !res.ok) return;
        const next: Record<string, MatchRow> = { ...local };
        for (const row of data.matches ?? []) {
          next[row.volunteerId] = row;
        }
        setMatches(next);
        setSource(data.source === "gemini" ? "gemini" : "heuristic");
      } catch {
        if (!cancelled) setSource("heuristic");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [request, volunteers]);

  return { matches, source, loading };
}
