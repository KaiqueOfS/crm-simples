import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatColor = "blue" | "green" | "amber" | "red" | "purple" | "default";

const VALUE_CLASS: Record<StatColor, string> = {
  blue:    "text-orbis-blue",
  green:   "text-orbis-green",
  amber:   "text-orbis-amber",
  red:     "text-orbis-red",
  purple:  "text-orbis-purple",
  default: "text-foreground",
};

const ICON_BG_CLASS: Record<StatColor, string> = {
  blue:    "bg-orbis-blue-tint text-orbis-blue",
  green:   "bg-orbis-green-tint text-orbis-green",
  amber:   "bg-orbis-amber-tint text-orbis-amber",
  red:     "bg-orbis-red-tint text-orbis-red",
  purple:  "bg-orbis-purple-tint text-orbis-purple",
  default: "bg-surface-1 text-muted-foreground",
};

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: StatColor;
  icon?: LucideIcon;
  onClick?: () => void;
  className?: string;
}

export function StatCard({ label, value, sub, color = "default", icon: Icon, onClick, className }: StatCardProps) {
  const Tag = onClick ? "button" : "div";
  // Números ganham o corpo grande da marca; textos ("Em breve") ficam menores.
  const ehNumero = typeof value === "number";

  return (
    <Tag
      onClick={onClick}
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-[var(--shadow-xs)] orbis-transition",
        onClick && "cursor-pointer hover:shadow-[var(--shadow-md)]",
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", ICON_BG_CLASS[color])}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </div>
        )}
        <p className="text-sm font-semibold leading-tight text-foreground">{label}</p>
      </div>
      <div>
        <p
          className={cn(
            "font-display font-bold leading-none tracking-tight tabular-nums",
            ehNumero ? "text-4xl" : "text-2xl",
            VALUE_CLASS[color],
          )}
        >
          {value}
        </p>
        {sub && <p className="mt-2 text-xs text-muted-foreground">{sub}</p>}
      </div>
    </Tag>
  );
}
