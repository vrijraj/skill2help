"use client";

import { Building2, CheckCircle2, Loader2, MapPin } from "lucide-react";
import type { HelpRequest } from "@/lib/types";
import { UrgencyPill } from "@/components/ui/UrgencyPill";
import { SkillChip } from "@/components/ui/SkillChip";
import { MatchBadge } from "@/components/ui/MatchBadge";
import { Button } from "@/components/ui/Button";
import { timeAgo } from "@/lib/utils";

export function NeedCard({
  request,
  matchScore,
  onApply,
  onNgoClick,
  actionLabel = "Share interest",
  appliedLabel,
  applying = false,
  index = 0,
}: {
  request: HelpRequest;
  matchScore?: number;
  onApply?: () => void;
  onNgoClick?: () => void;
  actionLabel?: string;
  appliedLabel?: string;
  applying?: boolean;
  index?: number;
}) {
  const alreadyApplied = Boolean(appliedLabel);

  return (
    <article
      className="material-card interactive animate-fade-up grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
      style={{ animationDelay: `${Math.min(index, 6) * 0.04}s` }}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
            {request.category}
          </span>
          <UrgencyPill level={request.urgencyLevel} />
          {typeof matchScore === "number" && (
            <MatchBadge score={matchScore} />
          )}
        </div>

        <h3 className="mt-3 text-base font-medium leading-snug text-ink sm:text-lg">
          {request.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
          {request.description || request.rawText}
        </p>

        {request.requiredSkills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {request.requiredSkills.map((s) => (
              <SkillChip key={s} label={s} />
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0 text-primary/70" />
            <span className="font-medium text-foreground">
              {request.location}
            </span>
          </span>
          {onNgoClick ? (
            <button
              type="button"
              onClick={onNgoClick}
              className="inline-flex items-center gap-1 rounded-md text-primary transition-colors hover:underline"
            >
              <Building2 className="size-3.5 shrink-0" />
              {request.ngoName}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Building2 className="size-3.5 shrink-0" />
              {request.ngoName}
            </span>
          )}
          <span className="text-xs">{timeAgo(request.createdAt)}</span>
        </div>
      </div>

      {alreadyApplied ? (
        <span className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-positive-soft px-4 text-sm font-medium text-positive sm:w-auto">
          <CheckCircle2 className="size-4" />
          {appliedLabel}
        </span>
      ) : onApply ? (
        <Button
          variant="secondary"
          className="w-full shrink-0 sm:w-auto"
          disabled={applying}
          onClick={onApply}
        >
          {applying ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Applying…
            </>
          ) : (
            actionLabel
          )}
        </Button>
      ) : null}
    </article>
  );
}
