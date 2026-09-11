"use client";

import { cn } from "@/lib/utils";

export function CategoryTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: readonly string[] | string[];
  active: string;
  onChange: (tab: string) => void;
}) {
  return (
    <div
      className="-mx-1 flex gap-0 overflow-x-auto px-1 pb-px scrollbar-thin"
      style={{ scrollbarWidth: "none" }}
    >
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onChange(tab)}
          className={cn(
            "shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-medium transition",
            active === tab
              ? "border-primary text-primary"
              : "border-transparent text-muted hover:text-foreground",
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
