"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Check,
  LayoutDashboard,
  Loader2,
  MapPin,
  Target,
  UserRound,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { getCategoryIcon } from "@/lib/category-icons";
import { CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

const FOCUS_AREAS = CATEGORIES.filter((c) => c !== "All");

export default function NgoProfilePage() {
  const { profile, loading, updateLocalProfile } = useAuth();
  const router = useRouter();
  const [orgName, setOrgName] = useState("");
  const [contactName, setContactName] = useState("");
  const [location, setLocation] = useState("");
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "ngo")) {
      router.push("/auth");
    }
  }, [loading, profile, router]);

  useEffect(() => {
    if (profile) {
      setOrgName(profile.orgName ?? profile.displayName ?? "");
      setContactName(profile.displayName ?? "");
      setLocation(profile.location ?? "");
      setFocusAreas(profile.skills ?? []);
      setBio(profile.bio ?? "");
    }
  }, [profile]);

  const progress = useMemo(() => {
    let done = 0;
    if (orgName.trim()) done += 1;
    if (contactName.trim()) done += 1;
    if (location.trim()) done += 1;
    if (focusAreas.length > 0) done += 1;
    if (bio.trim()) done += 1;
    return done;
  }, [orgName, contactName, location, focusAreas, bio]);

  const canSave =
    orgName.trim().length > 0 && contactName.trim().length > 0;

  function toggleFocus(area: string) {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area],
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setSaved(false);
    await updateLocalProfile({
      orgName: orgName.trim(),
      displayName: contactName.trim(),
      location: location.trim(),
      skills: focusAreas,
      bio: bio.trim(),
      onboarded: true,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  const initial = (orgName || profile.displayName).slice(0, 1).toUpperCase();

  return (
    <AppShell>
      <div className="page-wrap max-w-[720px] py-8 sm:py-12">
        <div className="animate-fade-up flex items-start gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-medium text-white">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="section-label">
              <Building2 className="size-3.5" />
              NGO profile
            </p>
            <h1 className="mt-3 text-[28px] font-normal tracking-tight text-ink sm:text-[32px]">
              Organization details
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-[15px]">
              Keep your org info up to date so volunteers know who they’re
              helping.
            </p>
          </div>
        </div>

        <div className="animate-fade-up stagger-1 mt-6">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>Profile completeness</span>
            <span className="font-medium text-ink">{progress} of 5</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${(progress / 5) * 100}%` }}
            />
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="animate-fade-up stagger-2 mt-8 space-y-4"
        >
          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Building2 className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-medium text-ink">
                  Organization name
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Shown on needs and to matched volunteers.
                </p>
                <input
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Bright Futures Trust"
                  className="input-field mt-4"
                />
              </div>
            </div>
          </section>

          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <UserRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-medium text-ink">
                  Contact person
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Name of the person managing this account.
                </p>
                <input
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Your name"
                  className="input-field mt-4"
                />
              </div>
            </div>
          </section>

          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <MapPin className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-medium text-ink">
                  Primary location
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  City or region where you mostly operate.
                </p>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="input-field mt-4"
                />
              </div>
            </div>
          </section>

          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Target className="size-4" />
                </span>
                <div>
                  <h2 className="text-base font-medium text-ink">
                    Focus areas
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Optional — helps volunteers understand your mission.
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-medium",
                  focusAreas.length > 0
                    ? "bg-positive-soft text-positive"
                    : "bg-surface-2 text-muted",
                )}
              >
                {focusAreas.length} selected
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {FOCUS_AREAS.map((area) => {
                const active = focusAreas.includes(area);
                const Icon = getCategoryIcon(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleFocus(area)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.97]",
                      active
                        ? "bg-primary-soft text-primary"
                        : "border border-border bg-surface text-muted hover:bg-surface-2 hover:text-ink",
                    )}
                  >
                    {active ? (
                      <Check className="size-3.5" />
                    ) : Icon ? (
                      <Icon className="size-3.5" />
                    ) : null}
                    {area}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <UserRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-medium text-ink">
                      About your organization
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">
                      Mission, community, or impact in a few lines.
                    </p>
                  </div>
                  <span className="text-xs text-muted">{bio.length}/320</span>
                </div>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value.slice(0, 320))}
                  rows={4}
                  placeholder="We work with local schools to improve literacy…"
                  className="input-field mt-4 resize-none"
                />
              </div>
            </div>
          </section>

          <div className="sticky bottom-4 z-10 pt-2">
            <div className="material-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <p className="px-1 text-sm text-muted">
                {saved
                  ? "Profile saved."
                  : canSave
                    ? "Changes apply to your dashboard and posted needs."
                    : "Organization and contact name are required."}
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link href="/ngo/dashboard" className="w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    className="w-full"
                  >
                    <LayoutDashboard className="size-4" />
                    Dashboard
                  </Button>
                </Link>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full shrink-0 sm:w-auto"
                  disabled={saving || !canSave}
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : saved ? (
                    <Check className="size-4" />
                  ) : (
                    <ArrowRight className="size-4" />
                  )}
                  {saved ? "Saved" : "Save profile"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
