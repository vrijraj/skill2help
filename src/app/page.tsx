"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown } from "lucide-react";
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

  async function apply(requestId: string, title: string, ngoId: string) {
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
      setToast("Interest shared with the NGO.");
      setTimeout(() => setToast(null), 2500);
    } finally {
      setApplyingId(null);
    }
  }

  return (
    <AppShell overlayNav>
      <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=2400&q=80"
          alt="Community volunteers holding hands in a circle"
          fill
          priority
          className="animate-hero-image object-cover object-[center_30%]"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,28,23,0.35)_0%,rgba(11,28,23,0.15)_35%,rgba(11,28,23,0.78)_100%)]" />

        <div className="relative page-wrap pb-14 pt-28 sm:pb-16">
          <h1 className="animate-fade-up font-display text-[clamp(3.25rem,11vw,7.5rem)] font-medium leading-[0.92] tracking-[-0.03em] text-white">
            Skill2Help
          </h1>
          <p className="animate-fade-up stagger-1 mt-5 max-w-[26rem] text-base leading-relaxed text-white/85 sm:text-lg">
            Grassroots needs meet willing skills — parsed by AI, matched in
            real time.
          </p>
          <div className="animate-fade-up stagger-2 mt-8 flex flex-wrap items-center gap-3">
            <Link href="/auth">
              <Button size="lg" variant="inverse">
                Start matching
              </Button>
            </Link>
            <a href="#needs">
              <Button
                size="lg"
                variant="ghost"
                className="border border-white/35 text-white hover:bg-white/10 hover:text-white"
              >
                Browse needs
                <ArrowDown className="size-4 opacity-80" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      <section id="needs" className="scroll-mt-24 bg-surface py-16 sm:py-24">
        <div className="page-wrap">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Live community needs
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted sm:text-base">
              Open requests from NGOs — filter by focus area and offer your
              skills.
            </p>
          </div>

          <div className="mt-10 border-b border-border">
            <CategoryTabs
              tabs={CATEGORIES}
              active={category}
              onChange={setCategory}
            />
          </div>

          <div>
            {filtered.map((request) => {
              const score =
                profile?.role === "volunteer"
                  ? computeMatchScore(profile, request).score
                  : undefined;
              return (
                <NeedCard
                  key={request.id}
                  request={request}
                  matchScore={score}
                  onApply={() =>
                    apply(request.id, request.title, request.ngoId)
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
              <p className="py-20 text-center text-muted">
                No needs in this category yet.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-background py-16 sm:py-20">
        <div className="page-wrap flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-md">
            <h2 className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
              Represent an NGO?
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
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
          <span className="font-display text-lg text-ink">Skill2Help</span>
          <span>Agentic community matching</span>
        </div>
      </footer>

      {toast && (
        <div className="animate-fade-up fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </AppShell>
  );
}
