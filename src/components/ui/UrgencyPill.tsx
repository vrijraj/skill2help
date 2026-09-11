import { cn } from "@/lib/utils";
import type { UrgencyLevel } from "@/lib/types";

const map: Record<UrgencyLevel, string> = {
  Low: "text-muted",
  Medium: "text-warning",
  High: "text-negative",
};

export function UrgencyPill({
  level,
  className,
}: {
  level: UrgencyLevel;
  className?: string;
}) {
  return (
    <span className={cn("text-xs font-medium", map[level], className)}>
      {level}
    </span>
  );
}
