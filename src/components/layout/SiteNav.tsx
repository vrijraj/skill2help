"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export function SiteNav({
  overlay = false,
}: {
  overlay?: boolean;
}) {
  const { profile, logout, isDemo, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const links =
    profile?.role === "ngo"
      ? [
          { href: "/ngo/dashboard", label: "Dashboard" },
          { href: "/ngo/portal", label: "Post a need" },
        ]
      : profile?.role === "volunteer"
        ? [
            { href: "/volunteer/dashboard", label: "Matches" },
            { href: "/volunteer/onboarding", label: "Profile" },
          ]
        : [
            { href: "/#needs", label: "Browse needs" },
            { href: "/auth", label: "Get started" },
          ];

  const overHero = overlay && !scrolled;
  const light = overHero;

  return (
    <header
      className={cn(
        "z-50 transition-[background,border-color,backdrop-filter] duration-300",
        overlay ? "fixed inset-x-0 top-0" : "sticky top-0",
        overHero
          ? "border-b border-transparent bg-transparent"
          : "border-b border-border/90 bg-background/90 backdrop-blur-lg",
      )}
    >
      <div className="page-wrap flex h-[4.25rem] items-center justify-between gap-4">
        <Link
          href="/"
          className={cn(
            "font-display text-[1.75rem] leading-none tracking-tight transition",
            light ? "text-white" : "text-ink",
          )}
        >
          Skill2Help
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-sm font-medium transition",
                light
                  ? "text-white/75 hover:text-white"
                  : pathname === link.href
                    ? "text-primary"
                    : "text-muted hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {isDemo && !loading && (
            <span
              className={cn(
                "hidden text-[11px] font-medium tracking-wide sm:inline",
                light ? "text-white/55" : "text-muted",
              )}
            >
              Demo
            </span>
          )}

          {!loading &&
            (profile ? (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
                className={cn(
                  "hidden rounded-md px-3.5 py-2 text-sm font-semibold transition sm:inline-flex",
                  light
                    ? "bg-white/15 text-white hover:bg-white/25"
                    : "border border-border bg-surface text-foreground hover:bg-surface-2",
                )}
              >
                Sign out
              </button>
            ) : (
              <Link
                href="/auth"
                className={cn(
                  "hidden rounded-md px-3.5 py-2 text-sm font-semibold transition sm:inline-flex",
                  light
                    ? "bg-white text-ink hover:bg-white/90"
                    : "bg-primary text-white hover:bg-primary-hover",
                )}
              >
                Sign in
              </Link>
            ))}

          <button
            type="button"
            className={cn(
              "inline-flex rounded-md p-2 md:hidden",
              light ? "text-white" : "text-ink",
            )}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-5 py-4 md:hidden">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-3 text-sm font-medium text-ink hover:bg-surface-2"
              >
                {link.label}
              </Link>
            ))}
            {profile ? (
              <button
                type="button"
                className="rounded-md px-3 py-3 text-left text-sm font-medium text-ink hover:bg-surface-2"
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
              >
                Sign out
              </button>
            ) : (
              <Link
                href="/auth"
                className="rounded-md bg-primary px-3 py-3 text-center text-sm font-semibold text-white"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
