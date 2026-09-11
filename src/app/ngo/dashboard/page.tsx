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
  cleanupDuplicateRequests,
  cleanupDuplicateApplications,
} from "@/lib/store";
import { useRequestGeminiMatches } from "@/lib/use-gemini-matches";
import type { Application, UserProfile } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

type Tab = "requests" | "matches" | "incoming" | "accepted";

function statusLabel(status: Application["status"]) {
  switch (status) {
    case "accepted":
      return "Accepted";
    case "invited":
      return "Invite sent";
    case "pending":
      return "Pending review";
    case "rejected":
      return "Rejected";
    default:
      return status;
  }
}

export default function NgoDashboardPage() {
  const { profile, loading } = useAuth();
  const { requests } = useHelpRequests();
  const { applications, createApplication, updateApplicationStatus } =
    useApplications({ ngoId: profile?.uid });
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("requests");
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [cleaning, setCleaning] = useState(false);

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
    return requests.filter((r) => r.ngoId === profile.uid);
  }, [requests, profile]);

  useEffect(() => {
    if (!selectedRequestId && myRequests[0]) {
      setSelectedRequestId(myRequests[0].id);
    }
  }, [myRequests, selectedRequestId]);

  const selected = myRequests.find((r) => r.id === selectedRequestId);

  const linkedIds = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(
      applications
        .filter(
          (a) => a.requestId === selected.id && a.status !== "rejected",
        )
        .map((a) => a.volunteerId),
    );
  }, [applications, selected]);

  const unmatchedCandidates = useMemo(
    () => candidates.filter((v) => !linkedIds.has(v.uid)),
    [candidates, linkedIds],
  );

  const {
    matches: geminiMatches,
    source: matchSource,
    loading: matchLoading,
  } = useRequestGeminiMatches(selected, unmatchedCandidates);

  const ranked = useMemo(() => {
    return unmatchedCandidates
      .map((v) => {
        const ai = geminiMatches[v.uid];
        return {
          volunteer: v,
          score: ai?.score ?? 0,
          matchedSkills: ai?.matchedSkills ?? [],
          missingSkills: ai?.missingSkills ?? [],
          reason: ai?.reason,
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [unmatchedCandidates, geminiMatches]);

  const incoming = applications.filter(
    (a) => a.initiatedBy === "volunteer" && a.status === "pending",
  );

  const accepted = applications.filter((a) => a.status === "accepted");

  const volunteersOnSelected = useMemo(() => {
    if (!selectedRequestId) return [];
    return applications
      .filter(
        (a) =>
          a.requestId === selectedRequestId &&
          (a.status === "accepted" ||
            a.status === "invited" ||
            a.status === "pending"),
      )
      .sort((a, b) => {
        const order = { accepted: 0, invited: 1, pending: 2, rejected: 3 };
        return order[a.status] - order[b.status];
      });
  }, [applications, selectedRequestId]);

  function acceptedCountFor(requestId: string) {
    return applications.filter(
      (a) => a.requestId === requestId && a.status === "accepted",
    ).length;
  }

  async function invite(volunteer: UserProfile, score: number) {
    if (!profile || !selected) return;
    const already = applications.some(
      (a) =>
        a.requestId === selected.id &&
        a.volunteerId === volunteer.uid &&
        a.status !== "rejected",
    );
    if (already) {
      setToast("This volunteer is already linked to this request.");
      setTimeout(() => setToast(null), 2200);
      return;
    }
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

  async function cleanDuplicates() {
    if (!profile || cleaning) return;
    setCleaning(true);
    try {
      const removedRequests = await cleanupDuplicateRequests(profile.uid);
      const removedApps = await cleanupDuplicateApplications({
        ngoId: profile.uid,
      });
      setToast(
        `Removed ${removedRequests} duplicate request(s) and ${removedApps} duplicate application(s).`,
      );
      setTimeout(() => setToast(null), 3500);
    } catch (err) {
      setToast(
        err instanceof Error ? err.message : "Cleanup failed — check Firestore rules",
      );
      setTimeout(() => setToast(null), 3500);
    } finally {
      setCleaning(false);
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
          title="Your hub"
          description={
            matchSource === "gemini"
              ? "Gemini ranks volunteers for each need. Manage invites and accepted helpers here."
              : "Manage posts, review matches, and see accepted volunteers under each request."
          }
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={cleaning}
                onClick={cleanDuplicates}
              >
                {cleaning ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                Clean duplicates
              </Button>
              <Link href="/ngo/portal">
                <Button>Post a need</Button>
              </Link>
            </div>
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
              {
                id: "accepted",
                label:
                  accepted.length > 0
                    ? `Accepted (${accepted.length})`
                    : "Accepted",
              },
            ]}
          />
        </div>

        {tab === "requests" && (
          <div>
            {myRequests.length === 0 && (
              <p className="py-20 text-center text-muted">
                No requests yet.{" "}
                <Link href="/ngo/portal" className="font-semibold text-primary">
                  Post a need
                </Link>
              </p>
            )}
            {myRequests.map((r) => {
              const count = acceptedCountFor(r.id);
              return (
                <div
                  key={r.id}
                  className="border-b border-border py-7"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRequestId(r.id);
                      setTab("matches");
                    }}
                    className="group flex w-full flex-col gap-2 text-left sm:flex-row sm:items-end sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span className="font-semibold uppercase tracking-[0.14em] text-primary">
                          {r.category}
                        </span>
                        <span className="text-border">·</span>
                        <UrgencyPill level={r.urgencyLevel} />
                        {count > 0 && (
                          <>
                            <span className="text-border">·</span>
                            <span className="font-semibold text-positive">
                              {count} accepted volunteer{count === 1 ? "" : "s"}
                            </span>
                          </>
                        )}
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
                  {count > 0 && (
                    <div className="mt-4 rounded-md bg-primary-soft/50 px-4 py-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                        Volunteers on this request
                      </p>
                      <ul className="mt-2 space-y-1">
                        {applications
                          .filter(
                            (a) =>
                              a.requestId === r.id && a.status === "accepted",
                          )
                          .map((a) => (
                            <li
                              key={a.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-sm"
                            >
                              <span className="font-medium text-ink">
                                {a.volunteerName}
                              </span>
                              <span className="text-positive">Accepted</span>
                            </li>
                          ))}
                      </ul>
                      <button
                        type="button"
                        className="mt-3 text-sm font-semibold text-primary"
                        onClick={() => {
                          setSelectedRequestId(r.id);
                          setTab("accepted");
                        }}
                      >
                        See all accepted →
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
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

            {selected && (
              <div className="mb-10">
                <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
                  Volunteers on this request
                </h3>
                {volunteersOnSelected.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">
                    No volunteers linked yet. Invite from suggested matches
                    below, or accept people from Incoming.
                  </p>
                ) : (
                  <div className="mt-2">
                    {volunteersOnSelected.map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4"
                      >
                        <div>
                          <p className="font-medium text-ink">
                            {app.volunteerName}
                          </p>
                          <p className="text-sm text-muted">
                            {statusLabel(app.status)}
                            {typeof app.score === "number"
                              ? ` · ${app.score}% match`
                              : ""}
                          </p>
                        </div>
                        {app.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="positive"
                              onClick={() =>
                                updateApplicationStatus(app.id, "accepted")
                              }
                            >
                              <Check className="size-3.5" /> Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() =>
                                updateApplicationStatus(app.id, "rejected")
                              }
                            >
                              <X className="size-3.5" /> Reject
                            </Button>
                          </div>
                        )}
                        {app.status === "accepted" && (
                          <span className="text-sm font-semibold text-positive">
                            Confirmed
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
              {matchLoading
                ? "Gemini is ranking volunteers…"
                : matchSource === "gemini"
                  ? "Gemini suggested matches"
                  : "Suggested matches"}
            </h3>
            {ranked.map(({ volunteer, score, matchedSkills, reason }) => (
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
                  {reason && (
                    <p className="mt-2 max-w-xl text-sm text-muted">{reason}</p>
                  )}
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
                    onClick={() => {
                      updateApplicationStatus(app.id, "accepted");
                      setToast(`${app.volunteerName} accepted`);
                      setTimeout(() => setToast(null), 2000);
                    }}
                  >
                    <Check className="size-3.5" /> Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      updateApplicationStatus(app.id, "rejected")
                    }
                  >
                    <X className="size-3.5" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "accepted" && (
          <div>
            {accepted.length === 0 && (
              <p className="py-20 text-center text-muted">
                No accepted volunteers yet. Accept people from Incoming, or
                wait for invite responses.
              </p>
            )}
            {myRequests.map((r) => {
              const forRequest = accepted.filter((a) => a.requestId === r.id);
              if (forRequest.length === 0) return null;
              return (
                <div key={r.id} className="border-b border-border py-8">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                    {r.category}
                  </p>
                  <h3 className="font-display mt-1 text-2xl text-ink">
                    {r.title}
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {forRequest.map((a) => (
                      <li
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-positive-soft/40 px-4 py-3"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            {a.volunteerName}
                          </p>
                          {typeof a.score === "number" && (
                            <p className="text-sm text-muted">
                              {a.score}% match
                            </p>
                          )}
                        </div>
                        <span className="text-sm font-semibold text-positive">
                          Accepted
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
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
