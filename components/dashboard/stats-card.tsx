import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const accentMap = {
  // New keys
  blue:      { icon: "text-[#58A6FF] bg-[#58A6FF]/10 border-[#58A6FF]/20", value: "text-[#58A6FF]" },
  green:     { icon: "text-[#3FB950] bg-[#3FB950]/10 border-[#3FB950]/20", value: "text-[#3FB950]" },
  amber:     { icon: "text-[#D29922] bg-[#D29922]/10 border-[#D29922]/20", value: "text-[#D29922]" },
  red:       { icon: "text-[#F85149] bg-[#F85149]/10 border-[#F85149]/20", value: "text-[#F85149]" },
  purple:    { icon: "text-[#BC8CFF] bg-[#BC8CFF]/10 border-[#BC8CFF]/20", value: "text-[#BC8CFF]" },
  // Legacy aliases so old pages don't crash
  primary:   { icon: "text-[#58A6FF] bg-[#58A6FF]/10 border-[#58A6FF]/20", value: "text-[#58A6FF]" },
  secondary: { icon: "text-[#BC8CFF] bg-[#BC8CFF]/10 border-[#BC8CFF]/20", value: "text-[#BC8CFF]" },
  accent:    { icon: "text-[#58A6FF] bg-[#58A6FF]/10 border-[#58A6FF]/20", value: "text-[#58A6FF]" },
  success:   { icon: "text-[#3FB950] bg-[#3FB950]/10 border-[#3FB950]/20", value: "text-[#3FB950]" },
  warning:   { icon: "text-[#D29922] bg-[#D29922]/10 border-[#D29922]/20", value: "text-[#D29922]" },
} as const;

type AccentKey = keyof typeof accentMap;

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  accent?: AccentKey;
  className?: string;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  accent,
  className,
}: StatsCardProps) {
  // Fallback to "blue" if an unknown accent is passed
  const colors = (accent && accentMap[accent]) ? accentMap[accent] : accentMap.blue;

  return (
    <div className={cn("stat-card animate-fade-in-up", className)}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
          {title}
        </p>
        <div className={cn("flex h-8 w-8 items-center justify-center rounded-md border", colors.icon)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className={cn("text-3xl font-bold tracking-tight", colors.value)}>
        {value}
      </p>
    </div>
  );
}
