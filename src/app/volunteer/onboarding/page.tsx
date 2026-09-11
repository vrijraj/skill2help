"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const SUGGESTED = [
  "Teaching",
  "English",
  "Hindi",
  "First Aid",
  "React",
  "TypeScript",
  "Firebase",
  "Cooking",
  "Logistics",
  "Event Planning",
  "Driving",
  "Childcare",
  "Gardening",
  "Public Speaking",
];

const AVAILABILITY = [
  { value: "Weekends", hint: "Sat–Sun" },
  { value: "Evenings", hint: "After work" },
  { value: "Weekdays", hint: "Mon–Fri" },
  { value: "Flexible", hint: "Anytime" },
] as const;

export default function VolunteerOnboardingPage() {
  const { profile, loading, updateLocalProfile } = useAuth();
  const router = useRouter();
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState("");
  const [location, setLocation] = useState("");
  const [availability, setAvailability] = useState("Weekends");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== "volunteer")) {
      router.push("/auth");
    }
  }, [loading, profile, router]);

  useEffect(() => {
    if (profile) {
      setSkills(profile.skills ?? []);
      setLocation(profile.location ?? "");
      setAvailability(profile.availability ?? "Weekends");
      setBio(profile.bio ?? "");
    }
  }, [profile]);

  const customSelected = useMemo(
    () => skills.filter((s) => !SUGGESTED.includes(s)),
    [skills],
  );

  const canSave = skills.length > 0 && location.trim().length > 0;
  const progress = useMemo(() => {
    let done = 0;
    if (skills.length > 0) done += 1;
    if (location.trim()) done += 1;
    if (availability) done += 1;
    if (bio.trim()) done += 1;
    return done;
  }, [skills, location, availability, bio]);

  function toggleSkill(skill: string) {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  }

  function addCustomSkill() {
    const s = customSkill.trim();
    if (!s) return;
    if (!skills.includes(s)) setSkills((p) => [...p, s]);
    setCustomSkill("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    await updateLocalProfile({
      skills,
      location,
      availability,
      bio,
      onboarded: true,
    });
    setSaving(false);
    router.push("/volunteer/dashboard");
  }

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  const firstName = profile.displayName.split(" ")[0] || "there";
  const initial = profile.displayName.slice(0, 1).toUpperCase();

  return (
    <AppShell>
      <div className="page-wrap max-w-[720px] py-8 sm:py-12">
        <div className="animate-fade-up flex items-start gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-medium text-white">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="section-label">
              <UserRound className="size-3.5" />
              Volunteer profile
            </p>
            <h1 className="mt-3 text-[28px] font-normal tracking-tight text-ink sm:text-[32px]">
              Hi, {firstName}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-[15px]">
              Tell us what you can help with. Gemini uses this to rank the best
              matches for you.
            </p>
          </div>
        </div>

        <div className="animate-fade-up stagger-1 mt-6">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>Profile completeness</span>
            <span className="font-medium text-ink">{progress} of 4</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${(progress / 4) * 100}%` }}
            />
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="animate-fade-up stagger-2 mt-8 space-y-4"
        >
          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <h2 className="text-base font-medium text-ink">Skills</h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Pick what you can offer. Select at least one.
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-medium",
                  skills.length > 0
                    ? "bg-positive-soft text-positive"
                    : "bg-surface-2 text-muted",
                )}
              >
                {skills.length} selected
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {SUGGESTED.map((s) => {
                const active = skills.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSkill(s)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.97]",
                      active
                        ? "bg-primary-soft text-primary"
                        : "border border-border bg-surface text-muted hover:bg-surface-2 hover:text-ink",
                    )}
                  >
                    {active && <Check className="size-3.5" />}
                    {s}
                  </button>
                );
              })}
              {customSelected.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSkill(s)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3.5 py-2 text-sm font-medium text-primary transition-all active:scale-[0.97]"
                >
                  <Check className="size-3.5" />
                  {s}
                  <X className="size-3.5 opacity-70" />
                </button>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <input
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomSkill();
                  }
                }}
                placeholder="Add a custom skill"
                className="input-field"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={addCustomSkill}
                disabled={!customSkill.trim()}
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>
          </section>

          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <MapPin className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-medium text-ink">Location</h2>
                <p className="mt-0.5 text-sm text-muted">
                  City name, or Remote if you can help online.
                </p>
                <input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mumbai or Remote"
                  className="input-field mt-4"
                />
              </div>
            </div>
          </section>

          <section className="material-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <CalendarDays className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-medium text-ink">Availability</h2>
                <p className="mt-0.5 text-sm text-muted">
                  When are you usually free to volunteer?
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {AVAILABILITY.map((opt) => {
                    const active = availability === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAvailability(opt.value)}
                        className={cn(
                          "rounded-2xl border px-3 py-3 text-left transition-all duration-200 active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary-soft"
                            : "border-border bg-surface hover:bg-surface-2",
                        )}
                      >
                        <p
                          className={cn(
                            "text-sm font-medium",
                            active ? "text-primary" : "text-ink",
                          )}
                        >
                          {opt.value}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">{opt.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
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
                      Short bio
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">Optional</p>
                  </div>
                  <span className="text-xs text-muted">{bio.length}/240</span>
                </div>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value.slice(0, 240))}
                  rows={4}
                  placeholder="What kind of impact do you want to make?"
                  className="input-field mt-4 resize-none"
                />
              </div>
            </div>
          </section>

          <div className="sticky bottom-4 z-10 pt-2">
            <div className="material-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <p className="px-1 text-sm text-muted">
                {canSave
                  ? "Looks good — we’ll start matching opportunities."
                  : "Add at least one skill and your location to continue."}
              </p>
              <Button
                type="submit"
                size="lg"
                className="w-full shrink-0 sm:w-auto"
                disabled={saving || !canSave}
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ArrowRight className="size-4" />
                )}
                Save &amp; view matches
              </Button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
