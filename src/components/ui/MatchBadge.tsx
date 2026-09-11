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
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums",
        score >= 70
          ? "bg-positive-soft text-positive"
          : score >= 40
            ? "bg-warning-soft text-[#b06000]"
            : "bg-negative-soft text-negative",
        className,
      )}
    >
      {score}% match
    </span>
  );
}
