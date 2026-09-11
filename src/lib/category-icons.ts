import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Cpu,
  HeartPulse,
  Leaf,
  Soup,
  Users,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Education: BookOpen,
  Healthcare: HeartPulse,
  Environment: Leaf,
  "Food & Relief": Soup,
  "Tech & Digital": Cpu,
  Community: Users,
};

export function getCategoryIcon(category: string): LucideIcon | null {
  return CATEGORY_ICONS[category] ?? null;
}
