import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function SkillChip({
  label,
  active,
  onClick,
  icon: Icon,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
  icon?: LucideIcon;
}) {
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200",
        active
          ? "bg-primary-soft text-primary"
          : "bg-surface-2 text-muted",
        onClick &&
          "cursor-pointer hover:bg-primary-soft hover:text-primary active:scale-[0.96]",
      )}
    >
      {Icon && <Icon className="size-3 shrink-0" />}
      {label}
    </Comp>
  );
}
