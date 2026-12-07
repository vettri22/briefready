import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { PriorityLevel, RequirementCategory } from "@/types/brief";

interface EvidenceBadgeProps {
  category: RequirementCategory;
  priority?: PriorityLevel;
}

const CATEGORY_CONFIG: Record<
  RequirementCategory,
  {
    label: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    label: "Confirmed",
    classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    Icon: CheckCircle2,
  },
  unclear: {
    label: "Unclear",
    classes: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    Icon: HelpCircle,
  },
  missing: {
    label: "Missing Decision",
    classes: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    Icon: AlertTriangle,
  },
};

const PRIORITY_CLASSES: Record<PriorityLevel, string> = {
  critical: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  high: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  medium: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  low: "border-slate-700 bg-slate-800/70 text-slate-300",
};

export function EvidenceBadge({ category, priority }: EvidenceBadgeProps) {
  const { label, classes, Icon } = CATEGORY_CONFIG[category];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
          classes
        )}
      >
        <Icon className="h-3 w-3" />
        {label}
      </span>

      {priority && (
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
            PRIORITY_CLASSES[priority]
          )}
        >
          {priority}
        </span>
      )}
    </div>
  );
}
