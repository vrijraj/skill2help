"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  UserRound,
  Wand2,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export function SiteNav({ overlay: _overlay = false }: { overlay?: boolean }) {
  const { profile, logout, isDemo, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return;

    function onPointerDown(e: MouseEvent) {
      if (
        accountRef.current &&
        !accountRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setAccountOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  const links =
    profile?.role === "ngo"
      ? [
          { href: "/ngo/dashboard", label: "Dashboard" },
          { href: "/ngo/portal", label: "Post a need" },
          { href: "/ngo/profile", label: "Profile" },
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

  const accountLinks =
    profile?.role === "ngo"
      ? [
          {
            href: "/ngo/dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
          },
          { href: "/ngo/portal", label: "Post a need", icon: Wand2 },
          { href: "/ngo/profile", label: "Edit profile", icon: UserRound },
        ]
      : profile?.role === "volunteer"
        ? [
            {
              href: "/volunteer/dashboard",
              label: "Matches",
              icon: Sparkles,
            },
            {
              href: "/volunteer/onboarding",
              label: "Edit profile",
              icon: UserRound,
            },
          ]
        : [];

  async function handleLogout() {
    setAccountOpen(false);
    await logout();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface">
      <div className="page-wrap flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <Link
            href="/"
            className="gm-logo shrink-0 transition-opacity hover:opacity-80"
          >
            <span className="gm-logo-mark transition-transform duration-200 hover:scale-105">
              S2
            </span>
            <span className="product-name">
              Skill<span className="text-primary">2</span>Help
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-all duration-200",
                  pathname === link.href
                    ? "bg-primary-soft text-primary"
                    : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1">
          {isDemo && !loading && (
            <span className="mr-1 hidden rounded-full bg-warning-soft px-2.5 py-1 text-[11px] font-medium text-[#b06000] sm:inline">
              Demo
            </span>
          )}

          {!loading &&
            (profile ? (
              <div className="relative ml-1" ref={accountRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-label="Account menu"
                  onClick={() => setAccountOpen((v) => !v)}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full bg-primary text-sm font-medium text-white transition-all duration-200 hover:brightness-110 active:scale-95",
                    accountOpen && "ring-2 ring-primary/35 ring-offset-2",
                  )}
                >
                  {profile.displayName.slice(0, 1).toUpperCase()}
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="animate-scale-in absolute right-0 z-50 mt-2 w-[min(300px,calc(100vw-2rem))] overflow-hidden rounded-[28px] border border-border bg-surface"
                  >
                    <div className="px-4 pb-3 pt-5 text-center">
                      <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-xl font-medium text-white">
                        {profile.displayName.slice(0, 1).toUpperCase()}
                      </div>
                      <p className="mt-3 text-base font-medium text-ink">
                        Hi, {profile.displayName.split(" ")[0]}!
                      </p>
                      <p className="mt-0.5 truncate text-sm capitalize text-muted">
                        {profile.email || profile.role}
                      </p>
                    </div>

                    <div className="mx-3 mb-3 overflow-hidden rounded-2xl border border-border">
                      {accountLinks.map((link) => {
                        const Icon = link.icon;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-3 border-b border-border px-4 py-3 text-sm text-ink transition-colors last:border-b-0 hover:bg-surface-2"
                          >
                            <Icon className="size-4 text-primary" />
                            {link.label}
                          </Link>
                        );
                      })}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-ink transition-colors hover:bg-surface-2"
                      >
                        <LogOut className="size-4 text-muted" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth"
                className="ml-1 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-hover active:scale-[0.97]"
              >
                Sign in
              </Link>
            ))}

          <button
            type="button"
            className="inline-flex rounded-full p-2 text-muted transition-colors hover:bg-surface-2 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="size-5 transition-transform duration-200" />
            ) : (
              <Menu className="size-5 transition-transform duration-200" />
            )}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-fade-in border-t border-border bg-surface px-4 py-3 md:hidden">
          <div className="page-wrap flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-surface-2"
              >
                {link.label}
              </Link>
            ))}
            {profile && (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full px-4 py-3 text-left text-sm font-medium text-ink transition-colors hover:bg-surface-2"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
