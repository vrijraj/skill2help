"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { MatchBadge } from "@/components/ui/MatchBadge";
import { UrgencyPill } from "@/components/ui/UrgencyPill";
import { SkillChip } from "@/components/ui/SkillChip";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { useAuth } from "@/lib/auth-context";
import {
  fetchVolunteerCandidates,
  useApplications,
  useHelpRequests,
} from "@/lib/store";
import { computeMatchScore } from "@/lib/demo-data";
import type { UserProfile } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

export default function NgoDashboardPage() {
  const { profile, loading } = useAuth();
  const { requests } = useHelpRequests();
  const { applications, createApplication, updateApplicationStatus } =
    useApplications({ ngoId: profile?.uid });
  const router = useRouter();
  const [tab, setTab] = useState<"requests" | "matches" | "incoming">(
    "requests",
  );
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "ngo")) {
      router.push("/auth");
    }
  }, [loading, profile, router]);

  useEffect(() => {
    fetchVolunteerCandidates().then(setCandidates);
  }, []);

  const myRequests = useMemo(() => {
    if (!profile) return [];
    const mine = requests.filter((r) => r.ngoId === profile.uid);
    return mine.length ? mine : requests.slice(0, 3);
  }, [requests, profile]);

  useEffect(() => {
    if (!selectedRequestId && myRequests[0]) {
      setSelectedRequestId(myRequests[0].id);
    }
  }, [myRequests, selectedRequestId]);

  const selected = myRequests.find((r) => r.id === selectedRequestId);

  const ranked = useMemo(() => {
    if (!selected) return [];
    return candidates
      .map((v) => ({
        volunteer: v,
        ...computeMatchScore(v, selected),
      }))
      .sort((a, b) => b.score - a.score);
  }, [candidates, selected]);

  const incoming = applications.filter(
    (a) => a.initiatedBy === "volunteer" && a.status === "pending",
  );

  async function invite(volunteer: UserProfile, score: number) {
    if (!profile || !selected) return;
    await createApplication({
      requestId: selected.id,
      volunteerId: volunteer.uid,
      volunteerName: volunteer.displayName,
      ngoId: profile.uid,
      status: "invited",
      score,
      initiatedBy: "ngo",
      requestTitle: selected.title,
    });
    setToast(`Invite sent to ${volunteer.displayName}`);
    setTimeout(() => setToast(null), 2200);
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
          title="Your hub"
          description="Manage posts, review matches, and respond to interest."
          action={
            <Link href="/ngo/portal">
              <Button>Post a need</Button>
            </Link>
          }
        />

        <div className="mt-8">
          <UnderlineTabs
            active={tab}
            onChange={setTab}
            tabs={[
              { id: "requests", label: "Requests" },
              { id: "matches", label: "Matches" },
              {
                id: "incoming",
                label:
                  incoming.length > 0
                    ? `Incoming (${incoming.length})`
                    : "Incoming",
              },
            ]}
          />
        </div>

        {tab === "requests" && (
          <div>
            {myRequests.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedRequestId(r.id);
                  setTab("matches");
                }}
                className="group flex w-full flex-col gap-2 border-b border-border py-7 text-left sm:flex-row sm:items-end sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    <span className="font-semibold uppercase tracking-[0.14em] text-primary">
                      {r.category}
                    </span>
                    <span className="text-border">·</span>
                    <UrgencyPill level={r.urgencyLevel} />
                  </div>
                  <p className="font-display mt-2 text-2xl text-ink group-hover:text-primary">
                    {r.title}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {r.location} · {timeAgo(r.createdAt)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-primary">
                  View matches →
                </span>
              </button>
            ))}
          </div>
        )}

        {tab === "matches" && (
          <div className="mt-6">
            <div className="mb-6 flex flex-wrap gap-2">
              {myRequests.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRequestId(r.id)}
                  className={cn(
                    "rounded-md px-3 py-2 text-xs font-semibold transition",
                    selectedRequestId === r.id
                      ? "bg-primary text-white"
                      : "bg-surface-2 text-muted hover:text-foreground",
                  )}
                >
                  {r.title.slice(0, 36)}
                  {r.title.length > 36 ? "…" : ""}
                </button>
              ))}
            </div>
            {ranked.map(({ volunteer, score, matchedSkills }) => (
              <div
                key={volunteer.uid}
                className="flex flex-col gap-4 border-b border-border py-7 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <p className="font-display text-2xl text-ink">
                      {volunteer.displayName}
                    </p>
                    <MatchBadge score={score} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {volunteer.location} · {volunteer.availability}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {matchedSkills.map((s) => (
                      <SkillChip key={s} label={s} active />
                    ))}
                  </div>
                </div>
                <Button size="sm" onClick={() => invite(volunteer, score)}>
                  Request to volunteer
                </Button>
              </div>
            ))}
          </div>
        )}

        {tab === "incoming" && (
          <div>
            {incoming.length === 0 && (
              <p className="py-20 text-center text-muted">
                No pending applications yet.
              </p>
            )}
            {incoming.map((app) => (
              <div
                key={app.id}
                className="flex flex-col gap-4 border-b border-border py-7 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-display text-2xl text-ink">
                    {app.volunteerName}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Interested in {app.requestTitle ?? "your need"}
                  </p>
                  {typeof app.score === "number" && (
                    <div className="mt-2">
                      <MatchBadge score={app.score} />
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="positive"
                    onClick={() => updateApplicationStatus(app.id, "accepted")}
                  >
                    <Check className="size-3.5" /> Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => updateApplicationStatus(app.id, "rejected")}
                  >
                    <X className="size-3.5" /> Reject
                  </Button>
                </div>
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
