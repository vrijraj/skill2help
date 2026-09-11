"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Check, Loader2, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { NeedCard } from "@/components/NeedCard";
import {
  ApplyConfirmModal,
  type ApplyConfirmTarget,
} from "@/components/ApplyConfirmModal";
import {
  NgoProfileModal,
  type NgoPreview,
} from "@/components/NgoProfileModal";
import { Button } from "@/components/ui/Button";
import { MatchBadge } from "@/components/ui/MatchBadge";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { useAuth } from "@/lib/auth-context";
import {
  fetchNgoProfiles,
  useApplications,
  useHelpRequests,
} from "@/lib/store";
import { useVolunteerGeminiMatches } from "@/lib/use-gemini-matches";
import type { HelpRequest, UserProfile } from "@/lib/types";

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
  const [applyConfirm, setApplyConfirm] =
    useState<ApplyConfirmTarget | null>(null);
  const [ngos, setNgos] = useState<UserProfile[]>([]);
  const [ngoPreview, setNgoPreview] = useState<NgoPreview | null>(null);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "volunteer")) {
      router.push("/auth");
      return;
    }
    if (profile && !profile.onboarded) {
      router.push("/volunteer/onboarding");
    }
  }, [loading, profile, router]);

  useEffect(() => {
    fetchNgoProfiles().then(setNgos);
  }, []);

  const ngoById = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const ngo of ngos) map.set(ngo.uid, ngo);
    return map;
  }, [ngos]);

  const applicationByRequest = useMemo(() => {
    const map = new Map<string, (typeof applications)[number]>();
    for (const app of applications) {
      if (app.status === "rejected") continue;
      const existing = map.get(app.requestId);
      if (!existing) {
        map.set(app.requestId, app);
        continue;
      }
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

  function openNgoProfile(ngoId: string, request?: HelpRequest) {
    const known = ngoById.get(ngoId);
    const fallbackName =
      request?.ngoName ||
      known?.orgName ||
      known?.displayName ||
      "Organization";
    setNgoPreview({
      ngo:
        known ??
        ({
          uid: ngoId,
          email: "",
          displayName: fallbackName,
          orgName: fallbackName,
          role: "ngo",
          createdAt: 0,
        } as UserProfile),
      request,
    });
  }

  function requestApply(
    requestId: string,
    title: string,
    ngoId: string,
    score: number,
    ngoName?: string,
  ) {
    if (!profile || applyingId) return;
    if (applicationByRequest.has(requestId)) {
      setToast("You already applied to this need.");
      setTimeout(() => setToast(null), 2000);
      return;
    }
    setApplyConfirm({ requestId, title, ngoId, score, ngoName });
  }

  async function confirmApply() {
    if (!profile || !applyConfirm || applyingId) return;
    const { requestId, title, ngoId, score } = applyConfirm;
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
      setApplyConfirm(null);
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
      <div className="page-wrap py-10 sm:py-12">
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
              <Button variant="secondary" size="sm" className="h-8 px-3 text-xs">
                Edit profile
              </Button>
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
          <div className="mt-6 grid gap-3">
            {ranked.map(({ request, score }, i) => (
              <NeedCard
                key={request.id}
                request={request}
                matchScore={score}
                index={i}
                actionLabel="Apply to help"
                appliedLabel={appliedLabelFor(request.id)}
                applying={applyingId === request.id}
                onNgoClick={() => openNgoProfile(request.ngoId, request)}
                onApply={() =>
                  requestApply(
                    request.id,
                    request.title,
                    request.ngoId,
                    score,
                    request.ngoName,
                  )
                }
              />
            ))}
          </div>
        )}

        {tab === "invites" && (
          <div className="mt-6 grid gap-3">
            {invites.length === 0 && (
              <div className="material-card px-6 py-16 text-center text-muted">
                No NGO invitations yet.
              </div>
            )}
            {invites.map((invite) => {
              const request = requests.find((r) => r.id === invite.requestId);
              const ngoName =
                request?.ngoName ||
                ngoById.get(invite.ngoId)?.orgName ||
                "NGO";
              return (
                <div
                  key={invite.id}
                  className="material-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-ink">
                      {invite.requestTitle ?? "Opportunity invite"}
                    </p>
                    <button
                      type="button"
                      onClick={() => openNgoProfile(invite.ngoId, request)}
                      className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      <Building2 className="size-3.5" />
                      {ngoName}
                    </button>
                    {typeof invite.score === "number" && (
                      <div className="mt-2">
                        <MatchBadge score={invite.score} />
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="positive"
                      className="h-8 px-3 text-xs"
                      onClick={() =>
                        updateApplicationStatus(invite.id, "accepted")
                      }
                    >
                      <Check className="size-3" /> Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      className="h-8 px-3 text-xs"
                      onClick={() =>
                        updateApplicationStatus(invite.id, "rejected")
                      }
                    >
                      <X className="size-3" /> Reject
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "apps" && (
          <div className="mt-6 grid gap-3">
            {myApps.length === 0 && (
              <div className="material-card px-6 py-16 text-center text-muted">
                You haven&apos;t applied yet.
              </div>
            )}
            {myApps.map((app) => {
              const request = requests.find((r) => r.id === app.requestId);
              const ngoName =
                request?.ngoName || ngoById.get(app.ngoId)?.orgName || "NGO";
              return (
                <div
                  key={app.id}
                  className="material-card flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-ink">
                      {app.requestTitle ?? app.requestId}
                    </p>
                    <button
                      type="button"
                      onClick={() => openNgoProfile(app.ngoId, request)}
                      className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      <Building2 className="size-3.5" />
                      {ngoName}
                    </button>
                    <p className="mt-1 text-xs capitalize text-muted">
                      Status: {app.status}
                    </p>
                  </div>
                  {typeof app.score === "number" && (
                    <MatchBadge score={app.score} />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {toast && (
        <div className="animate-fade-up fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white">
          {toast}
        </div>
      )}

      <NgoProfileModal
        preview={ngoPreview}
        onClose={() => setNgoPreview(null)}
      />

      <ApplyConfirmModal
        target={applyConfirm}
        applying={Boolean(applyingId && applyConfirm)}
        onConfirm={confirmApply}
        onClose={() => {
          if (!applyingId) setApplyConfirm(null);
        }}
      />
    </AppShell>
  );
}
