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
  secondary: "bg-primary-soft text-primary hover:bg-[#d2e3fc]",
  ghost:
    "bg-transparent text-primary border border-border hover:bg-surface-2",
  danger: "bg-negative-soft text-negative hover:brightness-[0.98]",
  positive: "bg-positive-soft text-positive hover:brightness-[0.98]",
  inverse: "bg-white text-primary border border-border hover:bg-surface-2",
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
        "inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[0.01em] transition-all duration-200 ease-out disabled:pointer-events-none disabled:opacity-40 active:scale-[0.97]",
        size === "sm" && "h-9 px-4 text-sm",
        size === "md" && "h-10 px-6 text-sm",
        size === "lg" && "h-12 px-7 text-[15px]",
        styles[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
