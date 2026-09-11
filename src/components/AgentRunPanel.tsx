"use client";

import {
  CalendarClock,
  Check,
  Loader2,
  MessageSquareText,
  Search,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MatchBadge } from "@/components/ui/MatchBadge";
import { SkillChip } from "@/components/ui/SkillChip";
import type { AgentRunResult, AgentStepId } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEP_ICON: Record<
  AgentStepId,
  typeof Wand2
> = {
  clarify: Wand2,
  search: Search,
  outreach: MessageSquareText,
  schedule: CalendarClock,
};

export function AgentRunPanel({
  result,
  running,
  onRun,
  onSendInvite,
  invitingId,
}: {
  result: AgentRunResult | null;
  running: boolean;
  onRun: () => void;
  onSendInvite?: (volunteerId: string, score: number) => void;
  invitingId?: string | null;
}) {
  return (
    <section className="material-card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-medium text-ink">Matching agent</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
              <Sparkles className="size-3" />
              Clarify → Search → Outreach → Schedule
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            Multi-step Gemini agent that refines the need, ranks volunteers,
            drafts invites, and suggests timing.
          </p>
        </div>
        <Button
          size="sm"
          className="h-8 px-3 text-xs"
          onClick={onRun}
          disabled={running}
        >
          {running ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Running…
            </>
          ) : (
            <>
              <Sparkles className="size-3.5" />
              {result ? "Re-run agent" : "Run agent"}
            </>
          )}
        </Button>
      </div>

      {running && !result && (
        <div className="flex items-center justify-center gap-2 px-6 py-10 text-sm text-muted">
          <Loader2 className="size-4 animate-spin" />
          Agent working through clarify → search → outreach → schedule…
        </div>
      )}

      {result && (
        <div className="space-y-5 p-4 sm:p-5">
          <ol className="grid gap-2 sm:grid-cols-4">
            {result.steps.map((step, i) => {
              const Icon = STEP_ICON[step.id];
              return (
                <li
                  key={step.id}
                  className={cn(
                    "rounded-xl border px-3 py-2.5",
                    step.status === "done"
                      ? "border-primary/25 bg-primary-soft/40"
                      : step.status === "needs_input"
                        ? "border-border bg-surface-2"
                        : "border-dashed border-border bg-surface",
                  )}
                >
                  <div className="flex items-center gap-1.5 text-xs font-medium text-ink">
                    <span className="flex size-5 items-center justify-center rounded-full bg-surface text-[10px] text-muted">
                      {i + 1}
                    </span>
                    <Icon className="size-3.5 text-primary" />
                    {step.title}
                    {step.status === "done" && (
                      <Check className="ml-auto size-3.5 text-positive" />
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted">
                    {step.detail}
                  </p>
                </li>
              );
            })}
          </ol>

          {result.clarify.assumptions.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted">Assumptions</p>
              <ul className="mt-1.5 list-inside list-disc text-sm text-ink">
                {result.clarify.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          {result.outreach.length > 0 && (
            <div>
              <p className="text-sm font-medium text-ink">Outreach drafts</p>
              <div className="mt-2 grid gap-2">
                {result.outreach.map((draft) => {
                  const score =
                    result.search.find((s) => s.volunteerId === draft.volunteerId)
                      ?.score ?? 0;
                  return (
                    <div
                      key={draft.volunteerId}
                      className="rounded-xl border border-border bg-surface px-3.5 py-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">
                            {draft.volunteerName}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {draft.subject}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <MatchBadge score={score} />
                          {onSendInvite && (
                            <Button
                              size="sm"
                              className="h-8 px-3 text-xs"
                              disabled={invitingId === draft.volunteerId}
                              onClick={() =>
                                onSendInvite(draft.volunteerId, score)
                              }
                            >
                              Send invite
                            </Button>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted">
                        {draft.message}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {result.schedule.suggestedWindows.length > 0 && (
            <div>
              <p className="text-sm font-medium text-ink">Schedule plan</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {result.schedule.suggestedWindows.map((w) => (
                  <div
                    key={w.label}
                    className="rounded-xl border border-border px-3.5 py-3"
                  >
                    <p className="text-sm font-medium text-ink">{w.label}</p>
                    <p className="mt-1 text-xs text-muted">{w.rationale}</p>
                  </div>
                ))}
              </div>
              {result.schedule.nextActions.length > 0 && (
                <ul className="mt-3 list-inside list-disc text-sm text-muted">
                  {result.schedule.nextActions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              )}
              {result.schedule.notes && (
                <p className="mt-2 text-xs text-muted">{result.schedule.notes}</p>
              )}
            </div>
          )}

          {result.search.length > 0 && (
            <div>
              <p className="text-sm font-medium text-ink">
                Top search results
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {result.search.slice(0, 5).map((c) => (
                  <div
                    key={c.volunteerId}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs"
                  >
                    <span className="font-medium text-ink">
                      {c.volunteerName}
                    </span>
                    <MatchBadge score={c.score} />
                    {c.matchedSkills.slice(0, 2).map((s) => (
                      <SkillChip key={s} label={s} active />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
