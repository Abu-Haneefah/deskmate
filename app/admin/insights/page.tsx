"use client";

import { Sparkles, TrendingUp, AlertTriangle, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { AIInsightsCard } from "@/components/shared/AIInsightsCard";
import { Badge } from "@/components/ui/Badge";

const WATCH_TOPICS = [
  {
    icon: TrendingUp,
    label: "Margin & revenue",
    value: "35.0% gross margin",
    note: "Healthy cushion against delivery & packaging costs.",
  },
  {
    icon: AlertTriangle,
    label: "Restock urgency",
    value: "4 priority SKUs",
    note: "HP 85A Toner & Whiteboard Markers should be replenished first.",
  },
  {
    icon: MessageCircle,
    label: "WhatsApp intent",
    value: "318 clicks → 142 sales",
    note: "Strong conversion across schools and corporate offices.",
  },
];

export default function AdminInsightsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            AI{" "}
            <span className="italic font-normal text-copper">insights</span>
          </>
        }
        description="Executive briefings, restock priorities, and margin analysis powered by Gemini."
        actions={
          <Badge variant="copper">
            <Sparkles className="h-3 w-3" />
            Gemini 3.5 Flash-Lite
          </Badge>
        }
      />

      <AIInsightsCard
        scope="admin"
        context="Revenue (paid): ₦4,820,500 (+14.2%). Active sales: 142. Balance due: ₦185,000 (Greensprings School owes ₦35,000). Gross profit: ₦1,687,175 (35.0%). Operating expenses: ₦442,175. Net profit: ₦1,245,000. Restock spend: ₦1,480,000. Cash flow: ₦892,400. Stock value: ₦6,340,000. Low stock items (threshold 5): HP 85A Black Toner (2 left), Whiteboard Markers 12pk (3 left), Double A A4 Paper Ream (4 left), 40-Leaf Exercise Books (5 left). Storefront visitors: 2,418. WhatsApp clicks: 318."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {WATCH_TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <div
              key={topic.label}
              className="rounded-2xl border border-outline-variant bg-surface-lowest p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate">{topic.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-low text-copper">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="font-serif text-2xl font-semibold text-ink">
                {topic.value}
              </p>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                {topic.note}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
