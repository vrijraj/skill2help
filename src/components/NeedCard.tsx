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
  /** When set, Apply is disabled and this status is shown instead */
  appliedLabel?: string;
  applying?: boolean;
  index?: number;
}) {
  const alreadyApplied = Boolean(appliedLabel);

  return (
    <article className="group grid gap-5 border-b border-border py-8 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <span className="font-semibold uppercase tracking-[0.14em] text-primary">
            {request.category}
          </span>
          <span className="text-border">·</span>
          <UrgencyPill level={request.urgencyLevel} />
          {typeof matchScore === "number" && (
            <>
              <span className="text-border">·</span>
              <MatchBadge score={matchScore} />
            </>
          )}
        </div>

        <h3 className="font-display mt-2.5 text-[1.65rem] leading-[1.2] tracking-[-0.02em] text-ink transition group-hover:text-primary sm:text-[1.85rem]">
          {request.title}
        </h3>

        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
          {request.description || request.rawText}
        </p>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {request.requiredSkills.map((s) => (
            <SkillChip key={s} label={s} />
          ))}
        </div>

        <p className="mt-4 text-sm text-muted">
          <span className="font-medium text-foreground/75">
            {request.location}
          </span>
          <span className="mx-2 text-border">·</span>
          {request.ngoName}
          <span className="mx-2 text-border">·</span>
          {timeAgo(request.createdAt)}
        </p>
      </div>

      {alreadyApplied ? (
        <span className="inline-flex w-full shrink-0 items-center justify-center rounded-md bg-positive-soft px-4 py-2.5 text-sm font-semibold text-positive sm:w-auto">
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
