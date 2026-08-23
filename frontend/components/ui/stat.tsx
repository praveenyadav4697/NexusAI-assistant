"use client";
import { ArrowDown, ArrowUp, Minus, type LucideIcon } from "lucide-react";
import { Card } from "./card";
import { cn } from "@/lib/utils";

export interface StatProps {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  hint?: React.ReactNode;
  delta?: number;
  deltaLabel?: string;
  className?: string;
}

export function Stat({
  label,
  value,
  icon: Icon,
  hint,
  delta,
  deltaLabel,
  className,
}: StatProps) {
  const DeltaIcon =
    delta == null || delta === 0 ? Minus : delta > 0 ? ArrowUp : ArrowDown;
  const deltaTone =
    delta == null || delta === 0
      ? "text-muted-foreground"
      : delta > 0
        ? "text-success"
        : "text-destructive";

  return (
    <Card
      className={cn(
        "p-5 flex flex-col gap-2.5 hover:border-border/80 transition-colors",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <p className="text-xs text-muted-foreground font-medium">{label}</p>
        {Icon && (
          <div className="h-8 w-8 rounded-lg bg-primary/8 text-primary/70 grid place-items-center">
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
      <div className="flex items-center text-xs min-h-[16px]">
        {typeof delta === "number" ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 font-medium",
              deltaTone,
            )}
          >
            <DeltaIcon className="h-3 w-3" />
            {Math.abs(delta).toFixed(1)}%
            {deltaLabel && (
              <span className="text-muted-foreground font-normal ml-1">
                {deltaLabel}
              </span>
            )}
          </span>
        ) : hint ? (
          <span className="text-muted-foreground">{hint}</span>
        ) : null}
      </div>
    </Card>
  );
}
