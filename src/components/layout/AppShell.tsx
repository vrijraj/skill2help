"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteNav } from "./SiteNav";

export function AppShell({
  children,
}: {
  children: ReactNode;
  overlayNav?: boolean;
  requests?: unknown;
  showResearch?: boolean;
  onSearch?: (q: string) => void;
  bare?: boolean;
}) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteNav overlay={pathname === "/"} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
