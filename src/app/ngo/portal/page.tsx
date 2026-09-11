"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Wand2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { SkillChip } from "@/components/ui/SkillChip";
import { UrgencyPill } from "@/components/ui/UrgencyPill";
import { useAuth } from "@/lib/auth-context";
import { useHelpRequests } from "@/lib/store";
import type { ParsedNeed } from "@/lib/types";

export default function NgoPortalPage() {
  const { profile, loading } = useAuth();
  const { createRequest } = useHelpRequests();
  const router = useRouter();
  const [rawText, setRawText] = useState(
    "We need 3 English teachers for kids this weekend in downtown Mumbai.",
  );
  const [parsed, setParsed] = useState<ParsedNeed | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "ngo")) {
      router.push("/auth");
    }
  }, [loading, profile, router]);

  async function parse() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Parse failed");
      setParsed(data.parsed);
      setMessage(
        data.source === "gemini"
          ? "Parsed with Gemini."
          : "Parsed successfully.",
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Parse failed");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!profile || !parsed) return;
    setSaving(true);
    try {
      await createRequest(profile, rawText, parsed);
      setMessage("Need published.");
      setTimeout(() => router.push("/ngo/dashboard"), 700);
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

  return (
    <AppShell>
      <div className="page-wrap py-10 sm:py-12">
        <PageHeader
          title="Describe your need"
          description="Write freely — Gemini turns it into structured skills, urgency, and location."
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="material-card p-6">
            <label className="text-sm font-medium text-ink">Your request</label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={11}
              className="input-field mt-3 min-h-[260px] resize-y leading-relaxed"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={parse} disabled={busy || !rawText.trim()}>
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Wand2 className="size-4" />
                )}
                Parse with Gemini
              </Button>
              <Button
                variant="secondary"
                disabled={!parsed || saving}
                onClick={publish}
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                Publish
              </Button>
            </div>
            {message && (
              <p className="mt-4 rounded-lg bg-positive-soft px-3 py-2.5 text-sm font-medium text-positive">
                {message}
              </p>
            )}
          </div>

          <div className="material-card p-6">
            <p className="text-sm font-medium text-ink">Structured preview</p>
            {!parsed ? (
              <div className="mt-3 flex min-h-[280px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-2 px-6 text-center text-sm text-muted">
                Run parse to preview structured fields
              </div>
            ) : (
              <div className="mt-3 space-y-5">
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
