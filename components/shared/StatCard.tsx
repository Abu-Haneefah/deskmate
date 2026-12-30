import React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { CountUp } from "@/components/motion/CountUp";

interface StatCardProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  badgeText?: string;
  badgeVariant?: "success" | "copper" | "neutral" | "ink";
  caption?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  prefix = "",
  suffix = "",
  badgeText,
  badgeVariant = "neutral",
  caption,
  icon,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-lowest p-5 transition-all duration-200 hover:border-copper/40 hover:shadow-[0_8px_24px_-12px_rgba(28,26,74,0.12)]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-on-surface-variant">{label}</span>
        {icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-low text-copper/90 transition-colors group-hover:bg-copper-tint group-hover:text-on-copper-tint">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
        <CountUp
          value={value}
          prefix={prefix}
          suffix={suffix}
          className="text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums"
        />
        {badgeText && <Badge variant={badgeVariant}>{badgeText}</Badge>}
      </div>

      {caption && (
        <p className="mt-3 text-xs leading-relaxed text-slate tabular-nums">
          {caption}
        </p>
      )}
    </div>
  );
}
