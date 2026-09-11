"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Check,
  ClipboardList,
  Loader2,
  MapPin,
  MoreVertical,
  Plus,
  Send,
  Sparkles,
  UserCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AgentRunPanel } from "@/components/AgentRunPanel";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { MatchBadge } from "@/components/ui/MatchBadge";
import { UrgencyPill } from "@/components/ui/UrgencyPill";
import { SkillChip } from "@/components/ui/SkillChip";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import {
  VolunteerProfileModal,
  type VolunteerPreview,
} from "@/components/VolunteerProfileModal";
import { useAuth } from "@/lib/auth-context";
import {
  fetchVolunteerCandidates,
  useApplications,
  useHelpRequests,
  cleanupDuplicateRequests,
  cleanupDuplicateApplications,
} from "@/lib/store";
import { useRequestGeminiMatches } from "@/lib/use-gemini-matches";
import type {
  AgentRunResult,
  Application,
  HelpRequest,
  UserProfile,
} from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

type Tab = "overview" | "matches" | "people";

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

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-medium text-primary",
        size === "sm" ? "size-8 text-xs" : "size-10 text-sm",
      )}
      aria-hidden
    >
      {initials(name) || "?"}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  accent,
  icon: Icon,
}: {
  label: string;
  value: number;
  hint?: string;
  accent?: boolean;
  icon: LucideIcon;
}) {
  return (
    <div className="material-card interactive animate-fade-up px-4 py-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-full",
            accent && value > 0 ? "bg-primary-soft text-primary" : "bg-surface-2 text-muted",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p
        className={cn(
          "mt-2 text-2xl font-normal tabular-nums tracking-tight",
          accent && value > 0 ? "text-primary" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="material-card flex flex-col items-center px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Users className="size-5" />
      </div>
      <p className="mt-4 text-base font-medium text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function FillBar({ filled, needed }: { filled: number; needed: number }) {
  const target = Math.max(needed, 1);
  const pct = Math.min(100, Math.round((filled / target) * 100));
  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
        <span>
          {filled} of {needed} volunteers
        </span>
        <span className="tabular-nums">{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div
          className={cn(
            "h-full origin-left rounded-full transition-all duration-500 ease-out",
            pct >= 100 ? "bg-positive" : "bg-primary",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function NgoDashboardPage() {
  const { profile, loading } = useAuth();
  const { requests } = useHelpRequests();
  const { applications, createApplication, updateApplicationStatus } =
    useApplications({ ngoId: profile?.uid });
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [cleaning, setCleaning] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [preview, setPreview] = useState<VolunteerPreview | null>(null);
  const [previewAppId, setPreviewAppId] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<AgentRunResult | null>(null);
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentInvitingId, setAgentInvitingId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "ngo")) {
      router.push("/auth");
    }
  }, [loading, profile, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "matches" || t === "people" || t === "overview") setTab(t);
  }, []);

  useEffect(() => {
    fetchVolunteerCandidates().then(setCandidates);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const myRequests = useMemo(() => {
    if (!profile) return [];
    return requests
      .filter((r) => r.ngoId === profile.uid)
      .sort((a, b) => b.createdAt - a.createdAt);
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

  const incoming = useMemo(
    () =>
      applications.filter(
        (a) => a.initiatedBy === "volunteer" && a.status === "pending",
      ),
    [applications],
  );

  const accepted = useMemo(
    () => applications.filter((a) => a.status === "accepted"),
    [applications],
  );

  const invitesSent = useMemo(
    () =>
      applications.filter(
        (a) => a.initiatedBy === "ngo" && a.status === "invited",
      ).length,
    [applications],
  );

  const openRequests = useMemo(
    () => myRequests.filter((r) => r.status === "open").length,
    [myRequests],
  );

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

  function neededFor(r: HelpRequest) {
    return r.volunteersNeeded && r.volunteersNeeded > 0
      ? r.volunteersNeeded
      : 1;
  }

  function goToMatches(requestId: string) {
    setSelectedRequestId(requestId);
    setTab("matches");
  }

  function goToPeople(requestId?: string) {
    if (requestId) setSelectedRequestId(requestId);
    setTab("people");
  }

  function resolveVolunteer(
    volunteerId: string,
    fallbackName: string,
  ): UserProfile {
    return (
      candidates.find((c) => c.uid === volunteerId) ?? {
        uid: volunteerId,
        email: "",
        displayName: fallbackName,
        role: "volunteer" as const,
        createdAt: 0,
      }
    );
  }

  function openApplicationProfile(app: Application) {
    const ai = geminiMatches[app.volunteerId];
    setPreviewAppId(app.id);
    setPreview({
      volunteer: resolveVolunteer(app.volunteerId, app.volunteerName),
      score: app.score ?? ai?.score,
      matchedSkills: ai?.matchedSkills,
      missingSkills: ai?.missingSkills,
      reason: ai?.reason,
      status: app.status,
      requestTitle: app.requestTitle,
    });
  }

  function openCandidateProfile(
    volunteer: UserProfile,
    extras?: {
      score?: number;
      matchedSkills?: string[];
      missingSkills?: string[];
      reason?: string;
    },
  ) {
    setPreviewAppId(null);
    setPreview({
      volunteer,
      score: extras?.score,
      matchedSkills: extras?.matchedSkills,
      missingSkills: extras?.missingSkills,
      reason: extras?.reason,
      requestTitle: selected?.title,
    });
  }

  function closePreview() {
    setPreview(null);
    setPreviewAppId(null);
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
    closePreview();
  }

  useEffect(() => {
    setAgentResult(null);
  }, [selectedRequestId]);

  async function runMatchingAgent() {
    if (!selected || agentRunning) return;
    setAgentRunning(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run",
          force: true,
          orgName: profile?.orgName || profile?.displayName,
          request: {
            id: selected.id,
            title: selected.title,
            category: selected.category,
            requiredSkills: selected.requiredSkills,
            location: selected.location,
            description: selected.description,
            urgencyLevel: selected.urgencyLevel,
            volunteersNeeded: selected.volunteersNeeded,
            rawText: selected.rawText,
            ngoName: selected.ngoName,
          },
          volunteers: unmatchedCandidates.map((v) => ({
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
      if (!res.ok) throw new Error(data.error || "Agent run failed");
      setAgentResult(data as AgentRunResult);
      setToast(
        data.source === "gemini"
          ? "Matching agent finished (Gemini)."
          : "Matching agent finished.",
      );
      setTimeout(() => setToast(null), 2200);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Agent run failed");
      setTimeout(() => setToast(null), 2800);
    } finally {
      setAgentRunning(false);
    }
  }

  async function inviteFromAgent(volunteerId: string, score: number) {
    const volunteer = candidates.find((v) => v.uid === volunteerId);
    if (!volunteer) {
      setToast("Volunteer not found in candidates.");
      setTimeout(() => setToast(null), 2200);
      return;
    }
    setAgentInvitingId(volunteerId);
    try {
      await invite(volunteer, score);
    } finally {
      setAgentInvitingId(null);
    }
  }

  async function cleanDuplicates() {
    if (!profile || cleaning) return;
    setMenuOpen(false);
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
        err instanceof Error
          ? err.message
          : "Cleanup failed — check Firestore rules",
      );
      setTimeout(() => setToast(null), 3500);
    } finally {
      setCleaning(false);
    }
  }

  async function acceptApp(app: Application) {
    await updateApplicationStatus(app.id, "accepted");
    setToast(`${app.volunteerName} accepted`);
    setTimeout(() => setToast(null), 2000);
    closePreview();
  }

  async function rejectApp(app: Application) {
    await updateApplicationStatus(app.id, "rejected");
    closePreview();
  }

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  const orgTitle =
    profile.orgName?.trim() || profile.displayName || "Dashboard";

  return (
    <AppShell>
      <div className="page-wrap py-10 sm:py-12">
        <PageHeader
          title={orgTitle}
          description={
            matchSource === "gemini"
              ? "Run the matching agent (clarify → search → outreach → schedule) or review Gemini-ranked volunteers."
              : "Manage posts, run the matching agent, and fill your open requests."
          }
          action={
            <div className="flex items-center gap-1.5">
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  aria-label="More actions"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((v) => !v)}
                  className="inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-surface-2"
                >
                  {cleaning ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <MoreVertical className="size-5" />
                  )}
                </button>
                {menuOpen && (
                  <div className="animate-fade-up absolute right-0 z-40 mt-1 w-52 overflow-hidden rounded-2xl border border-border bg-surface">
                    <button
                      type="button"
                      disabled={cleaning}
                      onClick={cleanDuplicates}
                      className="w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-surface-2 disabled:opacity-50"
                    >
                      Clean duplicates
                    </button>
                  </div>
                )}
              </div>
              <Link href="/ngo/profile">
                <Button variant="ghost">
                  <UserRound className="size-4" />
                  Profile
                </Button>
              </Link>
              <Link href="/ngo/portal">
                <Button>
                  <Plus className="size-4" />
                  Post a need
                </Button>
              </Link>
            </div>
          }
        />

        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Open requests"
            value={openRequests}
            icon={ClipboardList}
          />
          <StatCard
            label="Pending review"
            value={incoming.length}
            hint={incoming.length > 0 ? "Needs attention" : undefined}
            accent
            icon={Bell}
          />
          <StatCard label="Accepted" value={accepted.length} icon={UserCheck} />
          <StatCard label="Invites sent" value={invitesSent} icon={Send} />
        </div>

        <div className="mt-8">
          <UnderlineTabs
            active={tab}
            onChange={setTab}
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "matches", label: "Matches" },
              {
                id: "people",
                label:
                  accepted.length > 0
                    ? `People (${accepted.length})`
                    : "People",
              },
            ]}
          />
        </div>

        {tab === "overview" && (
          <div className="mt-6 space-y-8">
            {incoming.length > 0 && (
              <section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="text-sm font-medium text-ink">
                    Needs attention
                  </h2>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                    {incoming.length} pending
                  </span>
                </div>
                <div className="grid gap-3">
                  {incoming.map((app) => (
                    <div
                      key={app.id}
                      className="material-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <button
                        type="button"
                        onClick={() => openApplicationProfile(app)}
                        className="flex min-w-0 items-start gap-3 rounded-xl text-left transition-colors hover:bg-surface-2/80"
                      >
                        <Avatar name={app.volunteerName} />
                        <div className="min-w-0">
                          <p className="font-medium text-ink hover:text-primary">
                            {app.volunteerName}
                          </p>
                          <p className="mt-0.5 truncate text-sm text-muted">
                            Applied to {app.requestTitle ?? "your need"}
                          </p>
                          {typeof app.score === "number" && (
                            <div className="mt-2">
                              <MatchBadge score={app.score} />
                            </div>
                          )}
                          <p className="mt-1 text-xs text-primary">
                            View profile
                          </p>
                        </div>
                      </button>
                      <div className="flex shrink-0 gap-2 self-stretch sm:self-center">
                        <Button
                          size="sm"
                          variant="positive"
                          onClick={() => acceptApp(app)}
                        >
                          <Check className="size-3.5" /> Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => rejectApp(app)}
                        >
                          <X className="size-3.5" /> Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-sm font-medium text-ink">Your requests</h2>
                {myRequests.length > 0 && (
                  <Link
                    href="/ngo/portal"
                    className="text-sm font-medium text-primary"
                  >
                    Post another
                  </Link>
                )}
              </div>

              {myRequests.length === 0 ? (
                <EmptyState
                  title="No requests yet"
                  description="Describe a community need in plain language. Gemini will structure it so volunteers can match."
                  action={
                    <Link href="/ngo/portal">
                      <Button>
                        <Plus className="size-4" />
                        Post a need
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-3">
                  {myRequests.map((r) => {
                    const filled = acceptedCountFor(r.id);
                    const needed = neededFor(r);
                    return (
                      <div key={r.id} className="material-card p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                            {r.category}
                          </span>
                          <UrgencyPill level={r.urgencyLevel} />
                          <span className="text-xs capitalize text-muted">
                            {r.status}
                          </span>
                        </div>
                        <p className="mt-2 text-lg font-medium text-ink">
                          {r.title}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          {r.location} · {timeAgo(r.createdAt)}
                        </p>
                        <FillBar filled={filled} needed={needed} />
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            onClick={() => goToMatches(r.id)}
                          >
                            <Sparkles className="size-3.5" />
                            Find matches
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => goToPeople(r.id)}
                          >
                            View team
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "matches" && (
          <div className="mt-6">
            {myRequests.length === 0 ? (
              <EmptyState
                title="Post a need to see matches"
                description="Once you publish a request, Gemini will rank volunteers by skill fit."
                action={
                  <Link href="/ngo/portal">
                    <Button>
                      <Plus className="size-4" />
                      Post a need
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
                <aside className="material-card h-fit p-2 lg:sticky lg:top-20">
                  <p className="px-3 pb-2 pt-2 text-xs font-medium text-muted">
                    Select a need
                  </p>
                  <div className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
                    {myRequests.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedRequestId(r.id)}
                        className={cn(
                          "shrink-0 rounded-lg px-3 py-2.5 text-left text-sm transition lg:w-full",
                          selectedRequestId === r.id
                            ? "bg-primary-soft font-medium text-primary"
                            : "text-ink hover:bg-surface-2",
                        )}
                      >
                        <span className="line-clamp-2">{r.title}</span>
                        <span className="mt-0.5 block text-xs font-normal text-muted">
                          {acceptedCountFor(r.id)}/{neededFor(r)} filled
                        </span>
                      </button>
                    ))}
                  </div>
                </aside>

                <div className="min-w-0 space-y-5">
                  {selected && (
                    <div className="material-card p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                          {selected.category}
                        </span>
                        <UrgencyPill level={selected.urgencyLevel} />
                      </div>
                      <h2 className="mt-2 text-xl font-medium text-ink">
                        {selected.title}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {selected.location} · {timeAgo(selected.createdAt)}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {selected.requiredSkills.map((s) => (
                          <SkillChip key={s} label={s} />
                        ))}
                      </div>
                      <FillBar
                        filled={acceptedCountFor(selected.id)}
                        needed={neededFor(selected)}
                      />
                    </div>
                  )}

                  <section>
                    <h3 className="mb-3 text-sm font-medium text-ink">
                      Linked volunteers
                    </h3>
                    {volunteersOnSelected.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center text-sm text-muted">
                        No one linked yet. Invite from suggestions below, or
                        accept applicants from Overview.
                      </div>
                    ) : (
                      <div className="material-card divide-y divide-border">
                        {volunteersOnSelected.map((app) => (
                          <div
                            key={app.id}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                          >
                            <button
                              type="button"
                              onClick={() => openApplicationProfile(app)}
                              className="flex min-w-0 items-center gap-3 rounded-lg text-left transition-colors hover:bg-surface-2"
                            >
                              <Avatar name={app.volunteerName} size="sm" />
                              <div className="min-w-0">
                                <p className="font-medium text-ink hover:text-primary">
                                  {app.volunteerName}
                                </p>
                                <p className="text-sm text-muted">
                                  {statusLabel(app.status)}
                                  {typeof app.score === "number"
                                    ? ` · ${app.score}% match`
                                    : ""}
                                </p>
                              </div>
                            </button>
                            {app.status === "pending" && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="positive"
                                  onClick={() => acceptApp(app)}
                                >
                                  <Check className="size-3.5" /> Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => rejectApp(app)}
                                >
                                  <X className="size-3.5" /> Reject
                                </Button>
                              </div>
                            )}
                            {app.status === "accepted" && (
                              <span className="text-sm font-medium text-positive">
                                Confirmed
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="space-y-5">
                    <AgentRunPanel
                      result={agentResult}
                      running={agentRunning}
                      onRun={() => void runMatchingAgent()}
                      onSendInvite={(volunteerId, score) =>
                        void inviteFromAgent(volunteerId, score)
                      }
                      invitingId={agentInvitingId}
                    />
                  </section>

                  <section>
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-medium text-ink">
                            Suggested matches
                          </h3>
                          {matchLoading ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                              <Loader2 className="size-3.5 animate-spin" />
                              Ranking…
                            </span>
                          ) : matchSource === "gemini" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                              <Sparkles className="size-3" />
                              Gemini
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          Ranked by skill fit for this need. Open a profile for
                          full details.
                        </p>
                      </div>
                      {ranked.length > 0 && (
                        <span className="text-xs font-medium text-muted">
                          {ranked.length} candidate
                          {ranked.length === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>

                    {matchLoading && ranked.length === 0 ? (
                      <div className="material-card flex items-center justify-center gap-2 px-6 py-14 text-sm text-muted">
                        <Loader2 className="size-4 animate-spin" />
                        Finding the best volunteers…
                      </div>
                    ) : ranked.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-muted">
                        No more unmatched volunteers for this need.
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {ranked.map(
                          (
                            {
                              volunteer,
                              score,
                              matchedSkills,
                              missingSkills,
                              reason,
                            },
                            index,
                          ) => (
                            <article
                              key={volunteer.uid}
                              className="material-card interactive overflow-hidden p-0"
                            >
                              <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-start sm:gap-4 sm:p-4">
                                <div className="flex min-w-0 flex-1 gap-3">
                                  <div className="relative shrink-0">
                                    <div className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-xs font-medium text-primary">
                                      {initials(volunteer.displayName) || "?"}
                                    </div>
                                    <span className="absolute -left-1 -top-1 flex size-4 items-center justify-center rounded-full bg-ink text-[9px] font-medium text-white">
                                      {index + 1}
                                    </span>
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="text-sm font-medium text-ink sm:text-[15px]">
                                        {volunteer.displayName}
                                      </h4>
                                      <MatchBadge score={score} />
                                    </div>

                                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted">
                                      {volunteer.location && (
                                        <span className="inline-flex items-center gap-1">
                                          <MapPin className="size-3 text-primary/70" />
                                          {volunteer.location}
                                        </span>
                                      )}
                                      {volunteer.availability && (
                                        <span className="inline-flex items-center gap-1">
                                          <CalendarDays className="size-3 text-primary/70" />
                                          {volunteer.availability}
                                        </span>
                                      )}
                                    </div>

                                    {reason && (
                                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                                        {reason}
                                      </p>
                                    )}

                                    {(matchedSkills.length > 0 ||
                                      (missingSkills?.length ?? 0) > 0) && (
                                      <div className="mt-2 flex flex-wrap gap-1">
                                        {matchedSkills.map((s) => (
                                          <SkillChip
                                            key={s}
                                            label={s}
                                            active
                                          />
                                        ))}
                                        {missingSkills?.slice(0, 3).map((s) => (
                                          <SkillChip key={s} label={s} />
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex shrink-0 flex-row items-center gap-1.5 sm:flex-col sm:items-stretch sm:justify-center">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 px-3 text-xs"
                                    onClick={() =>
                                      openCandidateProfile(volunteer, {
                                        score,
                                        matchedSkills,
                                        missingSkills,
                                        reason,
                                      })
                                    }
                                  >
                                    <UserRound className="size-3" />
                                    Profile
                                  </Button>
                                  <Button
                                    size="sm"
                                    className="h-8 px-3 text-xs"
                                    onClick={() => invite(volunteer, score)}
                                  >
                                    <Send className="size-3" />
                                    Invite
                                  </Button>
                                </div>
                              </div>
                            </article>
                          ),
                        )}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "people" && (
          <div className="mt-6 grid gap-3">
            {accepted.length === 0 ? (
              <EmptyState
                title="No accepted volunteers yet"
                description="Accept applicants from Overview, or invite people from Matches and wait for their response."
                action={
                  <Button variant="secondary" onClick={() => setTab("matches")}>
                    <Sparkles className="size-4" />
                    Find matches
                  </Button>
                }
              />
            ) : (
              myRequests.map((r) => {
                const forRequest = accepted.filter(
                  (a) => a.requestId === r.id,
                );
                if (forRequest.length === 0) return null;
                return (
                  <div key={r.id} className="material-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                          {r.category}
                        </span>
                        <h3 className="mt-2 text-lg font-medium text-ink">
                          {r.title}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                          {forRequest.length} volunteer
                          {forRequest.length === 1 ? "" : "s"} confirmed
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => goToMatches(r.id)}
                      >
                        Find more
                      </Button>
                    </div>
                    <ul className="mt-4 space-y-2">
                      {forRequest.map((a) => (
                        <li key={a.id}>
                          <button
                            type="button"
                            onClick={() => openApplicationProfile(a)}
                            className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl bg-positive-soft/40 px-3 py-3 text-left transition-colors hover:bg-positive-soft/70"
                          >
                            <div className="flex items-center gap-3">
                              <Avatar name={a.volunteerName} size="sm" />
                              <div>
                                <p className="font-medium text-ink hover:text-primary">
                                  {a.volunteerName}
                                </p>
                                {typeof a.score === "number" && (
                                  <p className="text-sm text-muted">
                                    {a.score}% match
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="text-sm font-medium text-positive">
                              Accepted
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {toast && (
        <div className="animate-fade-up fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white">
          {toast}
        </div>
      )}

      <VolunteerProfileModal
        preview={preview}
        onClose={closePreview}
        onInvite={
          preview && !preview.status
            ? () =>
                invite(preview.volunteer, preview.score ?? 0)
            : undefined
        }
        onAccept={
          previewAppId
            ? () => {
                const app = applications.find((a) => a.id === previewAppId);
                if (app) void acceptApp(app);
              }
            : undefined
        }
        onReject={
          previewAppId
            ? () => {
                const app = applications.find((a) => a.id === previewAppId);
                if (app) void rejectApp(app);
              }
            : undefined
        }
      />
    </AppShell>
  );
}
