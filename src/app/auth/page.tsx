"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteNav } from "@/components/layout/SiteNav";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function AuthPage() {
  const { signInEmail, signUpEmail, signInGoogle, demoSignIn, isDemo } =
    useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<UserRole>("volunteer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function redirectFor(roleValue: UserRole, onboarded?: boolean) {
    if (roleValue === "ngo") router.push("/ngo/dashboard");
    else if (!onboarded) router.push("/volunteer/onboarding");
    else router.push("/volunteer/dashboard");
  }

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

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <div className="grid min-h-[calc(100vh-4.25rem)] lg:grid-cols-2">
        <div className="relative hidden lg:block">
          <Image
            src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1600&q=80"
            alt="People volunteering outdoors together"
            fill
            className="object-cover"
            priority
            sizes="50vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-ink/10" />
          <div className="absolute inset-x-0 bottom-0 p-12 text-white">
            <p className="font-display text-5xl font-medium tracking-tight">
              Skill2Help
            </p>
            <p className="mt-3 max-w-sm text-base leading-relaxed text-white/80">
              Match community needs to real skills.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center px-5 py-14 sm:px-10">
          <div className="animate-fade-up w-full max-w-[400px]">
            <h1 className="font-display text-4xl font-medium tracking-tight text-ink">
              {mode === "signin" ? "Welcome back" : "Join us"}
            </h1>
            <p className="mt-2 text-[15px] text-muted">
              Continue as a volunteer or NGO representative.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-2 rounded-lg bg-surface-2 p-1">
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
                    "rounded-md px-3 py-2.5 text-sm font-semibold transition",
                    role === value
                      ? "bg-surface text-ink shadow-sm"
                      : "text-muted",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={onSubmit} className="mt-6 space-y-3">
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
                <p className="rounded-md bg-negative-soft px-3 py-2.5 text-sm text-negative">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading
                  ? "Please wait…"
                  : mode === "signin"
                    ? "Sign in"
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
                variant="secondary"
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
                variant="ghost"
                className="w-full"
                onClick={() => {
                  demoSignIn(role);
                  redirectFor(role, true);
                }}
              >
                {isDemo ? "Try demo workspace" : "Open demo profile"}
              </Button>
            </div>

            <p className="mt-8 text-center text-sm text-muted">
              {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
              <button
                type="button"
                className="font-semibold text-primary"
                onClick={() =>
                  setMode((m) => (m === "signin" ? "signup" : "signin"))
                }
              >
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </p>

            <p className="mt-4 text-center text-xs text-muted">
              <Link href="/" className="hover:text-foreground">
                ← Back home
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
