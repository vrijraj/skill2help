"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import {
  ApplyConfirmModal,
  type ApplyConfirmTarget,
} from "@/components/ApplyConfirmModal";
import { AppShell } from "@/components/layout/AppShell";
import { NeedCard } from "@/components/NeedCard";
import { CategoryTabs } from "@/components/ui/CategoryTabs";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { useApplications, useHelpRequests } from "@/lib/store";
import { computeMatchScore } from "@/lib/demo-data";
import { CATEGORIES } from "@/lib/types";

export default function LandingPage() {
  const { profile } = useAuth();
  const { requests } = useHelpRequests();
  const { applications, createApplication } = useApplications({
    volunteerId: profile?.uid,
  });
  const router = useRouter();
  const [category, setCategory] = useState("All");
  const [toast, setToast] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [applyConfirm, setApplyConfirm] =
    useState<ApplyConfirmTarget | null>(null);

  const filtered = useMemo(() => {
    return requests.filter(
      (r) => category === "All" || r.category === category,
    );
  }, [requests, category]);

  const appliedRequestIds = useMemo(() => {
    const ids = new Set<string>();
    for (const app of applications) {
      if (app.status !== "rejected") ids.add(app.requestId);
    }
    return ids;
  }, [applications]);

  function appliedLabelFor(requestId: string) {
    const app = applications.find(
      (a) => a.requestId === requestId && a.status !== "rejected",
    );
    if (!app) return undefined;
    if (app.status === "accepted") return "Accepted";
    if (app.status === "invited") return "Invited";
    return "Applied";
  }

  function requestApply(
    requestId: string,
    title: string,
    ngoId: string,
    ngoName?: string,
  ) {
    if (!profile) {
      router.push("/auth");
      return;
    }
    if (profile.role !== "volunteer") {
      setToast("Switch to a volunteer account to share interest.");
      return;
    }
    if (appliedRequestIds.has(requestId) || applyingId) {
      setToast("You already applied to this need.");
      setTimeout(() => setToast(null), 2000);
      return;
    }
    const request = requests.find((r) => r.id === requestId);
    const score = request
      ? computeMatchScore(profile, request).score
      : undefined;
    setApplyConfirm({ requestId, title, ngoId, ngoName, score });
  }

  async function confirmApply() {
    if (!profile || !applyConfirm || applyingId) return;
    const { requestId, title, ngoId, score } = applyConfirm;
    setApplyingId(requestId);
    try {
      await createApplication({
        requestId,
        volunteerId: profile.uid,
        volunteerName: profile.displayName,
        ngoId,
        status: "pending",
        score,
        initiatedBy: "volunteer",
        requestTitle: title,
      });
      setApplyConfirm(null);
      setToast("Interest shared with the NGO.");
      setTimeout(() => setToast(null), 2500);
    } finally {
      setApplyingId(null);
    }
  }

  return (
    <AppShell>
      <section className="relative overflow-hidden border-b border-border bg-surface">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,#d2e3fc_0%,transparent_60%)]" />

        <div className="relative page-wrap flex min-h-[min(62vh,520px)] flex-col justify-center py-16 sm:py-20">
          <div className="animate-fade-up section-label w-fit self-start">
            <Sparkles className="size-3.5 animate-sparkle" />
            Powered by Gemini
          </div>
          <h1 className="animate-fade-up stagger-1 mt-5 max-w-3xl text-4xl font-normal leading-[1.15] tracking-tight text-ink sm:text-5xl md:text-6xl">
            Skill<span className="text-primary">2</span>Help
          </h1>
          <p className="animate-fade-up stagger-2 mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Match grassroots NGO needs with skilled volunteers — structured by
            a multi-step Gemini agent, ranked in real time.
          </p>
          <div className="animate-fade-up stagger-3 mt-8 flex flex-wrap gap-3">
            <Link href="/auth" className="group">
              <Button size="lg">
                Get started
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Button>
            </Link>
            <a href="#needs">
              <Button size="lg" variant="ghost">
                Browse needs
                <ArrowDown className="size-4 animate-soft-bounce" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      <section id="needs" className="scroll-mt-20 py-12 sm:py-14">
        <div className="page-wrap">
          <h2 className="text-2xl font-normal tracking-tight text-ink">
            Live community needs
          </h2>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Open requests from NGOs — filter by focus area and offer your
            skills.
          </p>

          <div className="mt-6">
            <CategoryTabs
              tabs={CATEGORIES}
              active={category}
              onChange={setCategory}
            />
          </div>

          <div className="mt-5 grid gap-3">
            {filtered.map((request, i) => {
              const score =
                profile?.role === "volunteer"
                  ? computeMatchScore(profile, request).score
                  : undefined;
              return (
                <NeedCard
                  key={request.id}
                  request={request}
                  matchScore={score}
                  index={i}
                  onApply={() =>
                    requestApply(
                      request.id,
                      request.title,
                      request.ngoId,
                      request.ngoName,
                    )
                  }
                  actionLabel="Apply to help"
                  appliedLabel={
                    profile?.role === "volunteer"
                      ? appliedLabelFor(request.id)
                      : undefined
                  }
                  applying={applyingId === request.id}
                />
              );
            })}
            {filtered.length === 0 && (
              <div className="material-card px-6 py-14 text-center text-muted">
                No needs in this category yet.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-surface py-12">
        <div className="page-wrap flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-md">
            <h2 className="text-xl font-normal tracking-tight text-ink sm:text-2xl">
              Represent an NGO?
            </h2>
            <p className="mt-2 text-sm text-muted sm:text-base">
              Post in plain language. Gemini structures the ask so volunteers
              can match on skills that matter.
            </p>
          </div>
          <Link href={profile?.role === "ngo" ? "/ngo/portal" : "/auth"}>
            <Button size="lg">Post a need</Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="page-wrap flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <span className="gm-logo !text-base">
            <span className="gm-logo-mark !size-7 !text-[10px]">S2</span>
            <span className="product-name">Skill2Help</span>
          </span>
          {/* <span>Google-style community matching</span> */}
        </div>
      </footer>

      {toast && (
        <div className="animate-fade-up fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
          {toast}
        </div>
      )}

      <ApplyConfirmModal
        target={applyConfirm}
        applying={Boolean(applyingId && applyConfirm)}
        onConfirm={confirmApply}
        onClose={() => {
          if (!applyingId) setApplyConfirm(null);
        }}
      />
    </AppShell>
  );
}
