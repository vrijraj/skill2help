import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "positive"
  | "inverse";

const styles: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary:
    "bg-surface text-foreground border border-border hover:border-[#c9d5cf] hover:bg-surface-2",
  ghost: "bg-transparent text-muted hover:bg-surface-2 hover:text-foreground",
  danger: "bg-negative-soft text-negative hover:brightness-95",
  positive: "bg-positive-soft text-positive hover:brightness-95",
  inverse: "bg-white text-ink hover:bg-white/90",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-semibold tracking-tight transition duration-150 disabled:pointer-events-none disabled:opacity-45",
        size === "sm" && "px-3 py-2 text-xs",
        size === "md" && "px-4 py-2.5 text-sm",
        size === "lg" && "min-h-12 px-6 py-3 text-[15px]",
        styles[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
