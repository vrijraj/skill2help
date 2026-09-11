"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles, Wand2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { SkillChip } from "@/components/ui/SkillChip";
import { UrgencyPill } from "@/components/ui/UrgencyPill";
import { useAuth } from "@/lib/auth-context";
import { useHelpRequests } from "@/lib/store";
import type { AgentClarifyResult, ParsedNeed } from "@/lib/types";

export default function NgoPortalPage() {
  const { profile, loading } = useAuth();
  const { createRequest } = useHelpRequests();
  const router = useRouter();
  const [rawText, setRawText] = useState(
    "We need English teachers for kids this weekend.",
  );
  const [parsed, setParsed] = useState<ParsedNeed | null>(null);
  const [clarify, setClarify] = useState<AgentClarifyResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "ngo")) {
      router.push("/auth");
    }
  }, [loading, profile, router]);

  async function runClarify(nextAnswers?: Record<string, string>) {
    setBusy(true);
    setMessage(null);
    const payloadAnswers = nextAnswers ?? answers;
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clarify",
          rawText,
          answers: payloadAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Clarify failed");
      const result = data.clarify as AgentClarifyResult;
      setClarify(result);
      setSource(data.source);
      if (result.ready) {
        setParsed(result.refinedNeed);
        setMessage(
          data.source === "gemini"
            ? "Agent clarified your need with Gemini."
            : "Need clarified.",
        );
      } else {
        setParsed(null);
        setMessage("Agent needs a few details before structuring this need.");
        const seed: Record<string, string> = {};
        for (const q of result.questions) {
          seed[q.id] = payloadAnswers[q.id] ?? "";
        }
        setAnswers(seed);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Clarify failed");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!profile || !parsed) return;
    setSaving(true);
    try {
      const enrichedRaw = [
        rawText.trim(),
        ...Object.entries(answers)
          .filter(([, v]) => v.trim())
          .map(([k, v]) => `${k}: ${v.trim()}`),
      ].join("\n");
      await createRequest(profile, enrichedRaw, parsed);
      setMessage("Need published. Open Matches to run the full agent.");
      setTimeout(() => router.push("/ngo/dashboard?tab=matches"), 700);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  const needsAnswers = Boolean(clarify && !clarify.ready);

  return (
    <AppShell>
      <div className="page-wrap py-10 sm:py-12">
        <PageHeader
          title="Describe your need"
          description="The matching agent clarifies missing details, then structures skills, urgency, and location."
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="material-card p-6">
            <label className="text-sm font-medium text-ink">Your request</label>
            <textarea
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setClarify(null);
                setParsed(null);
              }}
              rows={11}
              className="input-field mt-3 min-h-[220px] resize-y leading-relaxed"
            />

            {needsAnswers && (
              <div className="mt-4 space-y-3 rounded-xl border border-border bg-surface-2 p-4">
                <p className="text-sm font-medium text-ink">
                  Agent clarifying questions
                </p>
                {clarify!.questions.map((q) => (
                  <label key={q.id} className="block">
                    <span className="text-xs font-medium text-muted">
                      {q.prompt}
                    </span>
                    <input
                      className="input-field mt-1.5"
                      placeholder={q.placeholder}
                      value={answers[q.id] ?? ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                    />
                  </label>
                ))}
                <Button
                  size="sm"
                  className="h-8 px-3 text-xs"
                  disabled={busy}
                  onClick={() => void runClarify(answers)}
                >
                  {busy ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="size-3.5" />
                  )}
                  Continue agent
                </Button>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                onClick={() => void runClarify()}
                disabled={busy || !rawText.trim()}
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {needsAnswers ? "Re-check with agent" : "Clarify with agent"}
              </Button>
              <Button
                variant="secondary"
                disabled={!parsed || saving}
                onClick={() => void publish()}
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                Publish
              </Button>
            </div>
            {message && (
              <p className="mt-4 rounded-lg bg-positive-soft px-3 py-2.5 text-sm font-medium text-positive">
                {message}
                {source === "gemini" ? " · Gemini" : ""}
              </p>
            )}
          </div>

          <div className="material-card p-6">
            <p className="text-sm font-medium text-ink">Structured preview</p>
            {!parsed ? (
              <div className="mt-3 flex min-h-[280px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-2 px-6 text-center text-sm text-muted">
                Run the clarify agent to preview structured fields
              </div>
            ) : (
              <div className="mt-3 space-y-5">
                {clarify?.summary && (
                  <p className="rounded-lg bg-primary-soft/50 px-3 py-2 text-sm text-ink">
                    {clarify.summary}
                  </p>
                )}
                <div>
                  <p className="text-xs font-medium text-muted">Title</p>
                  <p className="mt-1 text-xl font-medium text-ink">
                    {parsed.title}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                    {parsed.category}
                  </span>
                  <UrgencyPill level={parsed.urgencyLevel} />
                  <span className="text-muted">{parsed.location}</span>
                  <span className="text-muted">
                    {parsed.volunteersNeeded} volunteers
                  </span>
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-muted">Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {parsed.requiredSkills.map((s) => (
                      <SkillChip key={s} label={s} active />
                    ))}
                  </div>
                </div>
                {clarify && clarify.assumptions.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-muted">
                      Assumptions
                    </p>
                    <ul className="list-inside list-disc text-sm text-muted">
                      {clarify.assumptions.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="text-sm leading-relaxed text-muted">
                  {parsed.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
