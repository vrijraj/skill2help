"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteNav } from "./SiteNav";

export function AppShell({
  children,
  overlayNav,
}: {
  children: ReactNode;
  overlayNav?: boolean;
  requests?: unknown;
  showResearch?: boolean;
  onSearch?: (q: string) => void;
  bare?: boolean;
}) {
  const pathname = usePathname();
  const overlay = overlayNav ?? pathname === "/";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav overlay={overlay} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
