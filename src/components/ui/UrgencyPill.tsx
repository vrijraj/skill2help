import { cn } from "@/lib/utils";
import type { UrgencyLevel } from "@/lib/types";

const map: Record<UrgencyLevel, string> = {
  Low: "bg-surface-2 text-muted",
  Medium: "bg-warning-soft text-[#b06000]",
  High: "bg-negative-soft text-negative",
};

export function UrgencyPill({
  level,
  className,
}: {
  level: UrgencyLevel;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        map[level],
        className,
      )}
    >
      {level}
    </span>
  );
}
