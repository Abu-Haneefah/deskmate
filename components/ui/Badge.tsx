import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "neutral" | "success" | "copper" | "warning" | "error" | "ink";
  className?: string;
}

const STYLES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  neutral: "bg-surface-container text-on-surface-variant border-outline-variant/60",
  success: "bg-success-container text-on-success-container border-success/15",
  copper: "bg-copper-tint text-on-copper-tint border-copper/20",
  warning: "bg-warning-container text-on-warning-container border-warning/20",
  error: "bg-error-container text-on-error-container border-error/20",
  ink: "bg-ink/8 text-ink border-ink/15",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.01em] whitespace-nowrap",
        STYLES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
