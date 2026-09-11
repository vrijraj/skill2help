"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { SiteNav } from "@/components/layout/SiteNav";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function AuthPage() {
  const {
    profile,
    loading: authLoading,
    signInEmail,
    signUpEmail,
    signInGoogle,
    demoSignIn,
    isDemo,
  } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<UserRole>("volunteer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function redirectFor(roleValue: UserRole, onboarded?: boolean) {
    if (roleValue === "ngo") router.replace("/ngo/dashboard");
    else if (!onboarded) router.replace("/volunteer/onboarding");
    else router.replace("/volunteer/dashboard");
  }

  useEffect(() => {
    if (authLoading || !profile) return;
    redirectFor(profile.role, profile.onboarded ?? profile.role === "ngo");
  }, [authLoading, profile, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        await signUpEmail(
          email,
          password,
          displayName || email.split("@")[0],
          role,
        );
        redirectFor(role, role === "ngo");
      } else {
        await signInEmail(email, password);
        redirectFor(role, true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <div className="animate-fade-up w-full max-w-[450px]">
          <div className="mb-8 text-center">
            <div className="mx-auto gm-logo-mark !size-12 !text-sm">S2</div>
            <h1 className="mt-5 text-2xl font-normal text-ink">
              {mode === "signin" ? "Sign in" : "Create your account"}
            </h1>
            <p className="mt-2 text-sm text-muted">to continue to Skill2Help</p>
          </div>

          <div className="material-card !rounded-[28px] p-8">
            <div className="grid grid-cols-2 gap-1 rounded-full bg-surface-2 p-1">
              {(
                [
                  ["volunteer", "Volunteer"],
                  ["ngo", "NGO"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRole(value)}
                  className={cn(
                    "rounded-full px-3 py-2.5 text-sm font-medium transition",
                    role === value
                      ? "bg-surface text-primary border border-border"
                      : "text-muted",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={
                    role === "ngo" ? "Organization name" : "Your name"
                  }
                  className="input-field"
                />
              )}
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="input-field"
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                minLength={6}
                className="input-field"
              />

              {error && (
                <p className="rounded-lg bg-negative-soft px-3 py-2.5 text-sm text-negative">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading
                  ? "Please wait…"
                  : mode === "signin"
                    ? "Next"
                    : "Create account"}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-muted">
              <div className="h-px flex-1 bg-border" />
              or
              <div className="h-px flex-1 bg-border" />
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={async () => {
                  setLoading(true);
                  try {
                    await signInGoogle(role);
                    redirectFor(role, role === "ngo");
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : "Google sign-in failed",
                    );
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Continue with Google
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  demoSignIn(role);
                  redirectFor(role, true);
                }}
              >
                {isDemo ? "Try demo workspace" : "Open demo profile"}
              </Button>
            </div>
          </div>

          <p className="mt-8 text-center text-sm text-muted">
            {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
            <button
              type="button"
              className="font-medium text-primary"
              onClick={() =>
                setMode((m) => (m === "signin" ? "signup" : "signin"))
              }
            >
              {mode === "signin" ? "Create account" : "Sign in"}
            </button>
          </p>

          <p className="mt-3 text-center text-xs text-muted">
            <Link href="/" className="hover:text-primary">
              ← Back home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
