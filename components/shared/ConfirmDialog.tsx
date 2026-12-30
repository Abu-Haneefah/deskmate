"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, X } from "lucide-react";
import { MOTION } from "@/config/motion";
import { cn } from "@/lib/utils";

export interface ConfirmOptions {
  title: string;
  description: string;
  summary?: Array<{ label: string; value: string }>;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger" | "copper";
  typeToConfirm?: string;
  onConfirm?: () => Promise<void> | void;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [typed, setTyped] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolver, setResolver] = useState<((value: boolean) => void) | null>(null);

  const confirm = useCallback((nextOptions: ConfirmOptions) => {
    setOptions(nextOptions);
    setTyped("");
    setError(null);
    setLoading(false);

    return new Promise<boolean>((resolve) => {
      setResolver(() => resolve);
    });
  }, []);

  const closeWith = useCallback(
    (result: boolean) => {
      setOptions(null);
      setLoading(false);
      setError(null);
      setTyped("");
      if (resolver) {
        resolver(result);
        setResolver(null);
      }
    },
    [resolver]
  );

  const handleConfirm = async () => {
    if (!options || loading) return;
    if (options.typeToConfirm && typed.trim() !== options.typeToConfirm) return;

    if (!options.onConfirm) {
      closeWith(true);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await options.onConfirm();
      closeWith(true);
    } catch (err) {
      setLoading(false);
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please retry."
      );
    }
  };

  const canConfirm =
    !options?.typeToConfirm || typed.trim() === options.typeToConfirm;

  const isDanger = options?.variant === "danger";
  const isCopper = options?.variant === "copper";

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}

      <AnimatePresence>
        {options && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="deskmate-confirm-title"
          >
            <motion.div
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: MOTION.duration.fast }}
              onClick={() => !loading && closeWith(false)}
            />

            <motion.div
              className="relative z-10 w-full max-w-md rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                      isDanger
                        ? "border-error/20 bg-error-container text-error"
                        : isCopper
                        ? "border-copper/25 bg-copper-tint text-on-copper-tint"
                        : "border-outline-variant bg-surface-low text-ink"
                    )}
                  >
                    {isDanger ? (
                      <ShieldAlert className="h-5 w-5" />
                    ) : isCopper ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h2
                      id="deskmate-confirm-title"
                      className="font-serif text-2xl font-semibold leading-tight text-ink"
                    >
                      {options.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => !loading && closeWith(false)}
                  aria-label="Close confirmation dialog"
                  className="rounded-lg p-1.5 text-slate transition-colors hover:bg-surface-low hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
                {options.description}
              </p>

              {options.summary && options.summary.length > 0 && (
                <div className="mt-4 rounded-xl border border-outline-variant bg-surface-low/70 p-3.5 space-y-2">
                  {options.summary.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-4 text-xs"
                    >
                      <span className="text-on-surface-variant">{row.label}</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {options.typeToConfirm && (
                <div className="mt-4">
                  <label className="block text-xs font-medium text-on-surface-variant">
                    Type{" "}
                    <span className="font-semibold text-ink">
                      {options.typeToConfirm}
                    </span>{" "}
                    to confirm
                  </label>
                  <input
                    type="text"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder={options.typeToConfirm}
                    className="mt-1.5 w-full rounded-[10px] border border-outline-variant bg-surface-lowest px-3 py-2 text-sm text-graphite outline-none transition-colors focus:border-ink"
                  />
                </div>
              )}

              {error && (
                <div className="mt-3 rounded-[10px] border border-error/25 bg-error-container px-3 py-2 text-xs text-on-error-container">
                  {error}
                </div>
              )}

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => closeWith(false)}
                  className="inline-flex h-10 items-center justify-center rounded-[10px] border border-outline-variant bg-surface-lowest px-4 text-sm font-semibold text-graphite transition-colors hover:bg-surface-low disabled:opacity-50"
                >
                  {options.cancelLabel ?? "Cancel"}
                </button>
                <button
                  type="button"
                  disabled={loading || !canConfirm}
                  onClick={handleConfirm}
                  className={cn(
                    "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold text-white transition-all disabled:cursor-not-allowed disabled:opacity-50",
                    isDanger
                      ? "bg-error hover:bg-error/90"
                      : isCopper
                      ? "bg-copper hover:bg-secondary"
                      : "bg-ink hover:bg-deep-ink"
                  )}
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {error ? "Retry" : options.confirmLabel ?? "Confirm action"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within a ConfirmProvider");
  }
  return ctx;
}
