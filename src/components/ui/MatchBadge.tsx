import { cn } from "@/lib/utils";

export function MatchBadge({
  score,
  className,
}: {
  score: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "text-sm font-semibold tabular-nums",
        score >= 70
          ? "text-positive"
          : score >= 40
            ? "text-warning"
            : "text-negative",
        className,
      )}
    >
      {score}% match
    </span>
  );
}
