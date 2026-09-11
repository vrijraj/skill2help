"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { SkillChip } from "@/components/ui/SkillChip";
import { useAuth } from "@/lib/auth-context";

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

  function toggleSkill(skill: string) {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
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

  return (
    <AppShell>
      <div className="page-wrap-narrow py-10 sm:py-12">
        <PageHeader
          title="Your profile"
          description="Skills and availability help us score the right opportunities."
        />

        <form
          onSubmit={onSubmit}
          className="material-card mt-8 space-y-7 p-6 sm:p-8"
        >
          <div>
            <label className="text-sm font-medium text-ink">Skills</label>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTED.map((s) => (
                <SkillChip
                  key={s}
                  label={s}
                  active={skills.includes(s)}
                  onClick={() => toggleSkill(s)}
                />
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                placeholder="Add a custom skill"
                className="input-field"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const s = customSkill.trim();
                  if (!s) return;
                  if (!skills.includes(s)) setSkills((p) => [...p, s]);
                  setCustomSkill("");
                }}
              >
                Add
              </Button>
            </div>
            {skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSkill(s)}
                    className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary"
                  >
                    {s} <X className="size-3" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-ink">Location</label>
            <input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or Remote"
              className="input-field mt-2"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-ink">Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="input-field mt-2"
            >
              <option>Weekends</option>
              <option>Evenings</option>
              <option>Weekdays</option>
              <option>Flexible</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-ink">Short bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="What kind of impact do you want to make?"
              className="input-field mt-2"
            />
          </div>

          <Button type="submit" disabled={saving || skills.length === 0}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            Save &amp; view matches
          </Button>
        </form>
      </div>
    </AppShell>
  );
}
