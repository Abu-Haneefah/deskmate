"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { MOTION } from "@/config/motion";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info" | "copper";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toast: (options: Omit<ToastMessage, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    container: string;
    iconWrap: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  success: {
    container: "border-success/25 bg-surface-lowest text-graphite",
    iconWrap: "bg-success-container text-success",
    Icon: CheckCircle2,
  },
  error: {
    container: "border-error/25 bg-surface-lowest text-graphite",
    iconWrap: "bg-error-container text-error",
    Icon: AlertCircle,
  },
  copper: {
    container: "border-copper/35 bg-deep-ink text-ivory",
    iconWrap: "bg-copper/20 text-light-copper",
    Icon: CheckCircle2,
  },
  info: {
    container: "border-outline-variant bg-surface-lowest text-graphite",
    iconWrap: "bg-surface-low text-ink",
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (options: Omit<ToastMessage, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = options.duration ?? 4500;

      setToasts((prev) => [...prev.slice(-3), { ...options, id }]);

      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}

      {/* Viewport */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 top-4 z-[100] flex w-full max-w-[360px] flex-col gap-2.5 sm:right-6 sm:top-6"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((item) => {
            const variant = item.variant ?? "info";
            const style = VARIANT_STYLES[variant];
            const Icon = style.Icon;
            const isDark = variant === "copper";

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: -14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{
                  duration: MOTION.duration.surface,
                  ease: MOTION.ease.paper,
                }}
                className={cn(
                  "pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-[0_16px_40px_-16px_rgba(23,21,59,0.28)] backdrop-blur-md",
                  style.container
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                    style.iconWrap
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-xs font-semibold leading-snug",
                      isDark ? "text-ivory" : "text-ink"
                    )}
                  >
                    {item.title}
                  </p>
                  {item.description && (
                    <p
                      className={cn(
                        "mt-0.5 text-[11px] leading-relaxed",
                        isDark ? "text-ivory/70" : "text-on-surface-variant"
                      )}
                    >
                      {item.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className={cn(
                    "rounded-md p-1 transition-colors cursor-pointer",
                    isDark
                      ? "text-ivory/50 hover:bg-white/10 hover:text-ivory"
                      : "text-slate hover:bg-surface-low hover:text-ink"
                  )}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
