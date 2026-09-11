import { cn } from "@/lib/utils";

export function SkillChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-all duration-200",
        active
          ? "bg-primary-soft text-primary"
          : "bg-surface-2 text-muted",
        onClick &&
          "cursor-pointer hover:bg-primary-soft hover:text-primary active:scale-[0.96]",
      )}
    >
      {label}
    </Comp>
  );
}
