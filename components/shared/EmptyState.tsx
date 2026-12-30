import React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-outline-variant bg-surface-lowest/70 px-6 py-12 text-center",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-outline-variant bg-surface-low text-copper">
        {icon}
      </div>
      <h3 className="mt-4 font-serif text-2xl font-semibold text-ink">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-on-surface-variant">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
