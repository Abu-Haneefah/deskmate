"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { RefreshCw, Sparkles } from "lucide-react";
import { useToast } from "@/components/shared/ToastProvider";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

interface InsightItem {
  title: string;
  detail: string;
  priority: "high" | "medium" | "low";
}

interface AIInsightsCardProps {
  scope: "admin" | "customer";
  context: string;
  className?: string;
}

const PRIORITY_BADGE: Record<InsightItem["priority"], string> = {
  high: "bg-copper/20 text-light-copper border-light-copper/40",
  medium: "bg-white/10 text-ivory/85 border-white/20",
  low: "bg-emerald-500/15 text-emerald-200 border-emerald-400/25",
};

export function AIInsightsCard({ scope, context, className }: AIInsightsCardProps) {
  const { toast } = useToast();
  const [headline, setHeadline] = useState("Analyzing your latest operations snapshot…");
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [source, setSource] = useState<"gemini" | "fallback">("fallback");
  const [loading, setLoading] = useState(true);

  const loadInsights = useCallback(
    async (notify = false) => {
      setLoading(true);
      try {
        const res = await fetch("/api/ai/insights", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ scope, context }),
        });

        const data = (await res.json()) as {
          headline?: string;
          insights?: InsightItem[];
          source?: "gemini" | "fallback";
          error?: string;
        };

        if (!res.ok) {
          const message = data.error || "Failed to load AI insights.";
          setHeadline("Unable to refresh insights right now.");
          toast({
            title: "Insights error",
            description: message,
            variant: "error",
          });
          return;
        }

        if (data.headline) setHeadline(data.headline);
        setInsights(data.insights ?? []);
        setSource(data.source ?? "fallback");

        if (data.error) {
          toast({
            title: "AI insights unavailable",
            description: data.error,
            variant: "error",
          });
        } else if (notify) {
          toast({
            title: "Insights refreshed",
            description: "Your latest briefing is up to date.",
            variant: "copper",
          });
        }
      } catch (err) {
        setHeadline("Unable to refresh insights right now.");
        toast({
          title: "Insights error",
          description:
            err instanceof Error ? err.message : "Unable to refresh insights right now.",
          variant: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [scope, context, toast]
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadInsights(false);
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadInsights]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
      className={cn(
        "rounded-2xl border border-light-copper/25 bg-deep-ink p-6 text-ivory shadow-[0_18px_40px_-26px_rgba(23,21,59,0.55)]",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-light-copper/35 bg-copper/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-light-copper">
              <Sparkles className="h-3 w-3" />
              {source === "gemini" ? "Gemini AI Insights" : "AI Insights"}
            </span>
          </div>
          <h2 className="font-serif text-2xl font-medium leading-snug text-ivory sm:text-[26px]">
            {headline}
          </h2>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadInsights(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-ivory transition-colors hover:border-light-copper/45 hover:bg-white/10 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={cn("h-3.5 w-3.5 text-light-copper", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {loading && insights.length === 0
          ? [1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-24 animate-pulse rounded-xl border border-white/10 bg-white/[0.04]"
              />
            ))
          : insights.map((item) => (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-ivory leading-snug">
                      {item.title}
                    </p>
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em]",
                        PRIORITY_BADGE[item.priority]
                      )}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-ivory/70">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
      </div>
    </motion.section>
  );
}
