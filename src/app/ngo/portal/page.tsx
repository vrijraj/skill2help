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
      <div className="page-wrap py-12 sm:py-16">
        <PageHeader
          title="Describe your need"
          description="Write freely — Gemini turns it into structured skills, urgency, and location."
        />

        <div className="mt-10 grid gap-12 lg:grid-cols-2">
          <div>
            <label className="text-sm font-semibold text-ink">
              Your request
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={11}
              className="input-field mt-2 min-h-[260px] resize-y leading-relaxed"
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
              <p className="mt-3 text-sm font-medium text-positive">{message}</p>
            )}
          </div>

          <div>
            <p className="text-sm font-semibold text-ink">Structured preview</p>
            {!parsed ? (
              <div className="mt-2 flex min-h-[280px] items-center justify-center border border-dashed border-border bg-surface-2/40 px-6 text-center text-sm text-muted">
                Run parse to preview structured fields
              </div>
            ) : (
              <div className="mt-2 space-y-6 border border-border bg-surface p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                    Title
                  </p>
                  <p className="font-display mt-1.5 text-2xl text-ink">
                    {parsed.title}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-semibold text-primary">
                    {parsed.category}
                  </span>
                  <UrgencyPill level={parsed.urgencyLevel} />
                  <span className="text-muted">{parsed.location}</span>
                  <span className="text-muted">
                    {parsed.volunteersNeeded} volunteers
                  </span>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                    Skills
                  </p>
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
