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
      className="flex gap-2 overflow-x-auto pb-1"
      style={{ scrollbarWidth: "none" }}
    >
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onChange(tab)}
          className={cn(
            "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.97]",
            active === tab
              ? "bg-primary-soft text-primary"
              : "border border-border bg-surface text-muted hover:bg-surface-2 hover:text-ink",
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
