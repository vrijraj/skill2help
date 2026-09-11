"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { NeedCard } from "@/components/NeedCard";
import { Button } from "@/components/ui/Button";
import { MatchBadge } from "@/components/ui/MatchBadge";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { useAuth } from "@/lib/auth-context";
import { useApplications, useHelpRequests } from "@/lib/store";
import { useVolunteerGeminiMatches } from "@/lib/use-gemini-matches";

export default function VolunteerDashboardPage() {
  const { profile, loading } = useAuth();
  const { requests } = useHelpRequests();
  const { applications, createApplication, updateApplicationStatus } =
    useApplications({ volunteerId: profile?.uid });
  const {
    matches: geminiMatches,
    source: matchSource,
    loading: matchLoading,
  } = useVolunteerGeminiMatches(profile, requests);
  const router = useRouter();
  const [tab, setTab] = useState<"matches" | "invites" | "apps">("matches");
  const [toast, setToast] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "volunteer")) {
      router.push("/auth");
      return;
    }
    if (profile && !profile.onboarded) {
      router.push("/volunteer/onboarding");
    }
  }, [loading, profile, router]);

  const applicationByRequest = useMemo(() => {
    const map = new Map<string, (typeof applications)[number]>();
    for (const app of applications) {
      if (app.status === "rejected") continue;
      const existing = map.get(app.requestId);
      if (!existing) {
        map.set(app.requestId, app);
        continue;
      }
      // Prefer accepted > invited > pending
      const rank = { accepted: 3, invited: 2, pending: 1, rejected: 0 };
      if (rank[app.status] > rank[existing.status]) {
        map.set(app.requestId, app);
      }
    }
    return map;
  }, [applications]);

  const ranked = useMemo(() => {
    if (!profile) return [];
    return requests
      .filter((r) => r.status === "open")
      .map((r) => {
        const ai = geminiMatches[r.id];
        return {
          request: r,
          score: ai?.score ?? 0,
          matchedSkills: ai?.matchedSkills ?? [],
          missingSkills: ai?.missingSkills ?? [],
          reason: ai?.reason,
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [requests, profile, geminiMatches]);

  const invites = applications.filter(
    (a) => a.initiatedBy === "ngo" && a.status === "invited",
  );
  const myApps = applications.filter((a) => a.initiatedBy === "volunteer");

  function appliedLabelFor(requestId: string) {
    const app = applicationByRequest.get(requestId);
    if (!app) return undefined;
    if (app.status === "accepted") return "Accepted";
    if (app.status === "invited") return "Invited";
    return "Applied";
  }

  async function apply(
    requestId: string,
    title: string,
    ngoId: string,
    score: number,
  ) {
    if (!profile || applyingId) return;
    if (applicationByRequest.has(requestId)) {
      setToast("You already applied to this need.");
      setTimeout(() => setToast(null), 2000);
      return;
    }
    setApplyingId(requestId);
    try {
      await createApplication({
        requestId,
        volunteerId: profile.uid,
        volunteerName: profile.displayName,
        ngoId,
        status: "pending",
        score,
        initiatedBy: "volunteer",
        requestTitle: title,
      });
      setToast("Application sent");
      setTimeout(() => setToast(null), 2000);
    } finally {
      setApplyingId(null);
    }
  }

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <AppShell>
      <div className="page-wrap py-12 sm:py-16">
        <PageHeader
          title={`Hello, ${profile.displayName.split(" ")[0]}`}
          description={
            matchSource === "gemini"
              ? "Opportunities ranked by Gemini agentic matching."
              : matchLoading
                ? "Scoring opportunities with Gemini…"
                : "Opportunities ranked by compatibility."
          }
          action={
            <Link href="/volunteer/onboarding">
              <Button variant="secondary">Edit profile</Button>
            </Link>
          }
        />

        <div className="mt-8">
          <UnderlineTabs
            active={tab}
            onChange={setTab}
            tabs={[
              { id: "matches", label: "Best matches" },
              { id: "invites", label: "Invitations" },
              { id: "apps", label: "Applications" },
            ]}
          />
        </div>

        {tab === "matches" && (
          <div>
            {ranked.map(({ request, score }) => (
              <NeedCard
                key={request.id}
                request={request}
                matchScore={score}
                actionLabel="Apply to help"
                appliedLabel={appliedLabelFor(request.id)}
                applying={applyingId === request.id}
                onApply={() =>
                  apply(request.id, request.title, request.ngoId, score)
                }
              />
            ))}
          </div>
        )}

        {tab === "invites" && (
          <div>
            {invites.length === 0 && (
              <p className="py-20 text-center text-muted">
                No NGO invitations yet.
              </p>
            )}
            {invites.map((invite) => (
              <div
                key={invite.id}
                className="flex flex-col gap-4 border-b border-border py-7 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-display text-2xl text-ink">
                    {invite.requestTitle ?? "Opportunity invite"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    An NGO requested you to volunteer
                  </p>
                  {typeof invite.score === "number" && (
                    <div className="mt-2">
                      <MatchBadge score={invite.score} />
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="positive"
                    onClick={() =>
                      updateApplicationStatus(invite.id, "accepted")
                    }
                  >
                    <Check className="size-3.5" /> Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      updateApplicationStatus(invite.id, "rejected")
                    }
                  >
                    <X className="size-3.5" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "apps" && (
          <div>
            {myApps.length === 0 && (
              <p className="py-20 text-center text-muted">
                You haven&apos;t applied yet.
              </p>
            )}
            {myApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-7"
              >
                <div>
                  <p className="font-display text-2xl text-ink">
                    {app.requestTitle ?? app.requestId}
                  </p>
                  <p className="mt-1 text-sm capitalize text-muted">
                    Status: {app.status}
                  </p>
                </div>
                {typeof app.score === "number" && (
                  <MatchBadge score={app.score} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-md bg-ink px-4 py-2.5 text-sm text-white">
          {toast}
        </div>
      )}
    </AppShell>
  );
}
