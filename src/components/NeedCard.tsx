"use client";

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
  actionLabel = "Share interest",
  appliedLabel,
  applying = false,
}: {
  request: HelpRequest;
  matchScore?: number;
  onApply?: () => void;
  actionLabel?: string;
  appliedLabel?: string;
  applying?: boolean;
  index?: number;
}) {
  const alreadyApplied = Boolean(appliedLabel);

  return (
    <article className="material-card grid gap-4 p-5 transition hover:bg-[#fafbff] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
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

        <p className="mt-3 text-sm text-muted">
          <span className="font-medium text-foreground">
            {request.location}
          </span>
          <span className="mx-1.5 text-border">·</span>
          {request.ngoName}
          <span className="mx-1.5 text-border">·</span>
          {timeAgo(request.createdAt)}
        </p>
      </div>

      {alreadyApplied ? (
        <span className="inline-flex h-10 w-full shrink-0 items-center justify-center rounded-full bg-positive-soft px-4 text-sm font-medium text-positive sm:w-auto">
          {appliedLabel}
        </span>
      ) : onApply ? (
        <Button
          variant="secondary"
          className="w-full shrink-0 sm:w-auto"
          disabled={applying}
          onClick={onApply}
        >
          {applying ? "Applying…" : actionLabel}
        </Button>
      ) : null}
    </article>
  );
}
