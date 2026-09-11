"use client";

import { useEffect } from "react";
import {
  CalendarDays,
  Check,
  Mail,
  MapPin,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MatchBadge } from "@/components/ui/MatchBadge";
import { SkillChip } from "@/components/ui/SkillChip";
import type { Application, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

export type VolunteerPreview = {
  volunteer: UserProfile;
  score?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
  reason?: string;
  status?: Application["status"];
  requestTitle?: string;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function statusCopy(status?: Application["status"]) {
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
      return null;
  }
}

export function VolunteerProfileModal({
  preview,
  onClose,
  onInvite,
  onAccept,
  onReject,
}: {
  preview: VolunteerPreview | null;
  onClose: () => void;
  onInvite?: () => void;
  onAccept?: () => void;
  onReject?: () => void;
}) {
  useEffect(() => {
    if (!preview) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [preview, onClose]);

  if (!preview) return null;

  const { volunteer, score, matchedSkills, missingSkills, reason, status, requestTitle } =
    preview;
  const statusLabel = statusCopy(status);
  const skills = volunteer.skills ?? [];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="volunteer-profile-title"
        className="animate-scale-in flex max-h-[92vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[28px] border border-border bg-surface sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-medium text-white">
              {initials(volunteer.displayName) || "?"}
            </div>
            <div className="min-w-0">
              <h2
                id="volunteer-profile-title"
                className="truncate text-xl font-normal text-ink"
              >
                {volunteer.displayName}
              </h2>
              <p className="mt-0.5 text-sm capitalize text-muted">Volunteer</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5">
          <div className="flex flex-wrap items-center gap-2">
            {typeof score === "number" && <MatchBadge score={score} />}
            {statusLabel && (
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-medium",
                  status === "accepted"
                    ? "bg-positive-soft text-positive"
                    : status === "pending"
                      ? "bg-warning-soft text-[#b06000]"
                      : "bg-primary-soft text-primary",
                )}
              >
                {statusLabel}
              </span>
            )}
          </div>

          {requestTitle && (
            <p className="mt-3 text-sm text-muted">
              Related to{" "}
              <span className="font-medium text-ink">{requestTitle}</span>
            </p>
          )}

          {reason && (
            <div className="mt-4 rounded-2xl bg-primary-soft/60 px-4 py-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <Sparkles className="size-3.5" />
                Gemini match note
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{reason}</p>
            </div>
          )}

          <dl className="mt-5 space-y-4">
            {volunteer.email && (
              <div className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-muted" />
                <div>
                  <dt className="text-xs font-medium text-muted">Email</dt>
                  <dd className="mt-0.5 text-sm text-ink">{volunteer.email}</dd>
                </div>
              </div>
            )}
            {volunteer.location && (
              <div className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted" />
                <div>
                  <dt className="text-xs font-medium text-muted">Location</dt>
                  <dd className="mt-0.5 text-sm text-ink">
                    {volunteer.location}
                  </dd>
                </div>
              </div>
            )}
            {volunteer.availability && (
              <div className="flex gap-3">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted" />
                <div>
                  <dt className="text-xs font-medium text-muted">Availability</dt>
                  <dd className="mt-0.5 text-sm text-ink">
                    {volunteer.availability}
                  </dd>
                </div>
              </div>
            )}
          </dl>

          {skills.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-medium text-muted">Skills</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <SkillChip
                    key={s}
                    label={s}
                    active={matchedSkills?.includes(s)}
                  />
                ))}
              </div>
            </div>
          )}

          {matchedSkills && matchedSkills.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted">Matched skills</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {matchedSkills.map((s) => (
                  <SkillChip key={s} label={s} active />
                ))}
              </div>
            </div>
          )}

          {missingSkills && missingSkills.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted">Missing skills</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {missingSkills.map((s) => (
                  <SkillChip key={s} label={s} />
                ))}
              </div>
            </div>
          )}

          {volunteer.bio && (
            <div className="mt-5">
              <p className="text-xs font-medium text-muted">About</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">
                {volunteer.bio}
              </p>
            </div>
          )}

          {!volunteer.email &&
            !volunteer.location &&
            !volunteer.availability &&
            skills.length === 0 &&
            !volunteer.bio && (
              <p className="mt-4 text-sm text-muted">
                Limited profile details are available for this volunteer.
              </p>
            )}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-4">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          {status === "pending" && onAccept && onReject && (
            <>
              <Button variant="danger" onClick={onReject}>
                <X className="size-3.5" /> Reject
              </Button>
              <Button variant="positive" onClick={onAccept}>
                <Check className="size-3.5" /> Accept
              </Button>
            </>
          )}
          {!status && onInvite && (
            <Button onClick={onInvite}>
              <Send className="size-3.5" /> Invite
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
