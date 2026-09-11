"use client";

import { useEffect } from "react";
import { Building2, MapPin, Target, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SkillChip } from "@/components/ui/SkillChip";
import { getCategoryIcon } from "@/lib/category-icons";
import type { HelpRequest, UserProfile } from "@/lib/types";

export type NgoPreview = {
  ngo: UserProfile;
  request?: HelpRequest;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function NgoProfileModal({
  preview,
  onClose,
}: {
  preview: NgoPreview | null;
  onClose: () => void;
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

  const { ngo, request } = preview;
  const orgLabel = ngo.orgName?.trim() || ngo.displayName;
  const focusAreas = ngo.skills ?? [];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ngo-profile-title"
        className="animate-scale-in flex max-h-[92vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[28px] border border-border bg-surface sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-medium text-white">
              {initials(orgLabel) || "?"}
            </div>
            <div className="min-w-0">
              <h2
                id="ngo-profile-title"
                className="truncate text-xl font-normal text-ink"
              >
                {orgLabel}
              </h2>
              <p className="mt-0.5 text-sm text-muted">NGO organization</p>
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
          {request && (
            <div className="rounded-2xl bg-primary-soft/60 px-4 py-3">
              <p className="text-xs font-medium text-primary">Related need</p>
              <p className="mt-1 text-sm font-medium text-ink">{request.title}</p>
              <p className="mt-0.5 text-xs text-muted">
                {request.category} · {request.location}
              </p>
            </div>
          )}

          <dl className="mt-5 space-y-4">
            {ngo.displayName && ngo.orgName && (
              <div className="flex gap-3">
                <Building2 className="mt-0.5 size-4 shrink-0 text-muted" />
                <div>
                  <dt className="text-xs font-medium text-muted">
                    Contact person
                  </dt>
                  <dd className="mt-0.5 text-sm text-ink">{ngo.displayName}</dd>
                </div>
              </div>
            )}
            {ngo.location && (
              <div className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted" />
                <div>
                  <dt className="text-xs font-medium text-muted">Location</dt>
                  <dd className="mt-0.5 text-sm text-ink">{ngo.location}</dd>
                </div>
              </div>
            )}
          </dl>

          {focusAreas.length > 0 && (
            <div className="mt-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <Target className="size-3.5" />
                Focus areas
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {focusAreas.map((s) => (
                  <SkillChip
                    key={s}
                    label={s}
                    active
                    icon={getCategoryIcon(s) ?? undefined}
                  />
                ))}
              </div>
            </div>
          )}

          {ngo.bio && (
            <div className="mt-5">
              <p className="text-xs font-medium text-muted">About</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{ngo.bio}</p>
            </div>
          )}

          {!ngo.location &&
            focusAreas.length === 0 &&
            !ngo.bio && (
              <p className="mt-4 text-sm text-muted">
                Limited organization details are available for this NGO.
              </p>
            )}
        </div>

        <div className="flex justify-end border-t border-border px-5 py-4">
          <Button variant="ghost" size="sm" className="h-8 px-3 text-xs" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
