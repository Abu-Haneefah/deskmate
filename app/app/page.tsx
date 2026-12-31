"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  MessageCircle,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/shared/ToastProvider";
import {
  estimateDaysLeft,
  formatStockBalance,
  suggestedReorderQty,
  useCustomerPortal,
} from "@/features/customer/CustomerPortalProvider";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

export default function CustomerOverviewPage() {
  const { toast } = useToast();
  const {
    profile,
    locations,
    items,
    activity,
    searchQuery,
    selectedLocation,
    lowItems,
    stockHealthPct,
    shortestRunwayItem,
    monthlySpend,
    logUsage,
  } = useCustomerPortal();

  const [usageItemId, setUsageItemId] = useState(items[0]?.id ?? "");
  const [usageQty, setUsageQty] = useState("1");
  const [usageLocation, setUsageLocation] = useState(
    items[0]?.location ?? locations[0] ?? "Admin Office"
  );

  const activeUsageItem =
    items.find((i) => i.id === usageItemId) ?? items[0] ?? null;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedLocation !== "all" && item.location !== selectedLocation) {
        return false;
      }
      if (!q) return true;
      return `${item.name} ${item.location} ${item.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [items, searchQuery, selectedLocation]);

  const reorderItems = lowItems.slice(0, 3);
  const reorderUrl = buildWhatsAppOrderUrl({
    organization: profile.organizationName,
    items: lowItems.map((i) => ({
      name: i.name,
      packSize: i.unit,
      quantity: suggestedReorderQty(i),
      unitPrice: i.lastCost,
    })),
  });

  const handleQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUsageItem) return;
    const qty = Math.max(1, Math.floor(Number(usageQty) || 1));
    if (activeUsageItem.quantity <= 0) {
      toast({
        title: "Out of stock",
        description: `${activeUsageItem.name} has 0 remaining. Record stock in first.`,
        variant: "error",
      });
      return;
    }

    logUsage({
      itemId: activeUsageItem.id,
      quantity: Math.min(qty, activeUsageItem.quantity),
      location: usageLocation || activeUsageItem.location,
    });
    toast({
      title: "Usage logged",
      description: `Deducted ${Math.min(qty, activeUsageItem.quantity)} ${activeUsageItem.unit} of ${activeUsageItem.name}.`,
      variant: "copper",
    });
    setUsageQty("1");
  };

  return (
    <div className="space-y-6">
      {/* Greeting Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[42px]">
            Supply overview for{" "}
            <span className="italic font-normal text-copper">
              {profile.organizationName}
            </span>
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Track classroom and office stock, log daily usage, and reorder before resumption.
          </p>
        </div>

        <Link
          href="/app/settings"
          className="inline-flex h-8 shrink-0 items-center self-start rounded-full border border-outline-variant bg-surface-low px-3.5 text-[11px] font-semibold text-ink transition-colors hover:border-copper/45 sm:self-auto"
        >
          Daily email digest:{" "}
          <span className="ml-1 text-copper">
            {profile.dailyDigestEnabled ? "On" : "Off"}
          </span>
        </Link>
      </div>

      {/* KPI Row */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Stock health"
          value={stockHealthPct}
          suffix="%"
          badgeText={
            filteredItems.length === 0
              ? "No items"
              : stockHealthPct >= 75
                ? "Healthy"
                : "Attention"
          }
          badgeVariant={
            filteredItems.length === 0
              ? "neutral"
              : stockHealthPct >= 75
                ? "success"
                : "copper"
          }
          caption={`${Math.max(0, filteredItems.length - lowItems.length)} of ${filteredItems.length} items above reorder level`}
          icon={<ShieldCheck className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Items running low"
          value={lowItems.length}
          suffix={lowItems.length === 1 ? " item" : " items"}
          badgeText={lowItems.length > 0 ? "Reorder" : "Stocked"}
          badgeVariant={lowItems.length > 0 ? "copper" : "success"}
          caption="At or below your reorder threshold"
          icon={<AlertTriangle className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Spending this month"
          value={monthlySpend}
          prefix="₦"
          badgeText={new Date().toLocaleString("en-NG", {
            month: "short",
            year: "numeric",
          })}
          badgeVariant="neutral"
          caption="Synced from Deskmate receipts"
          icon={<Wallet className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Shortest runway"
          value={shortestRunwayItem?.days ?? 0}
          suffix={shortestRunwayItem?.days === 1 ? " day" : " days"}
          badgeText={
            !shortestRunwayItem
              ? "Empty"
              : shortestRunwayItem.days <= 7
                ? "Urgent"
                : "Stable"
          }
          badgeVariant={
            !shortestRunwayItem
              ? "neutral"
              : shortestRunwayItem.days <= 7
                ? "copper"
                : "success"
          }
          caption={
            shortestRunwayItem
              ? `${shortestRunwayItem.item.name.split(" (")[0]} (${shortestRunwayItem.item.location})`
              : "Add items to track runway"
          }
          icon={<Clock className="h-3.5 w-3.5" />}
        />
      </motion.section>

      {/* Middle 2-Column Section */}
      <section className="grid gap-5 xl:grid-cols-12">
        {/* Left: Items Needing Reorder */}
        <div className="flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-7">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Items needing reorder
                </h2>
                <p className="mt-0.5 text-xs text-slate">
                  Estimated days left calculated from your 30-day usage history
                </p>
              </div>
              <Badge variant={lowItems.length > 0 ? "copper" : "success"}>
                {lowItems.length} {lowItems.length === 1 ? "alert" : "alerts"}
              </Badge>
            </div>

            {reorderItems.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-outline-variant bg-surface-low/50 px-5 py-10 text-center text-xs text-slate">
                All tracked supplies are comfortably above their reorder thresholds.
              </div>
            ) : (
              <div className="mt-5 space-y-3.5">
                {reorderItems.map((item) => {
                  const days = estimateDaysLeft(item);
                  const maxRef = Math.max(item.reorderLevel * 2.5, 4);
                  const pct = Math.min(100, Math.round((item.quantity / maxRef) * 100));
                  const suggested = suggestedReorderQty(item);
                  const isUrgent = days <= 5;

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-outline-variant/80 bg-ivory/60 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <p className="font-semibold text-ink">{item.name}</p>
                        <p className="font-semibold text-on-copper-tint tabular-nums">
                          {item.quantity} {item.unit} left · ~{days} days
                        </p>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-low">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.65, ease: MOTION.ease.paper }}
                          className={cn(
                            "h-full rounded-full",
                            isUrgent ? "bg-copper animate-copper-pulse" : "bg-copper/80"
                          )}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate">
                        <span>
                          Location: {item.location} · Reorder level:{" "}
                          {item.reorderLevel} {item.unit}
                        </span>
                        <span className="font-semibold text-ink tabular-nums">
                          Suggested: {suggested} {item.unit}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-outline-variant/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-slate">
              Sends pre-filled quantities to Deskmate WhatsApp
            </p>
            <a
              href={reorderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink"
            >
              <MessageCircle className="h-3.5 w-3.5 text-light-copper" />
              Reorder {Math.max(1, lowItems.length)} items on WhatsApp
            </a>
          </div>
        </div>

        {/* Right: Quick Log Usage + Recent Activity */}
        <div className="flex flex-col gap-5 xl:col-span-5">
          <form
            onSubmit={handleQuickLog}
            className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4"
          >
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Quick log usage
              </h2>
              <p className="mt-0.5 text-xs text-slate">
                Record items issued to a classroom or department
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite">
                Supply item
              </label>
              <Select
                value={activeUsageItem?.id ?? ""}
                onChange={(val) => {
                  setUsageItemId(val);
                  const found = items.find((i) => i.id === val);
                  if (found) setUsageLocation(found.location);
                }}
                className="mt-1"
                options={items.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Quantity used
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, activeUsageItem?.quantity ?? 1)}
                  value={usageQty}
                  onChange={(e) => setUsageQty(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Location
                </label>
                <Select
                  value={usageLocation}
                  onChange={setUsageLocation}
                  className="mt-1"
                  options={locations.map((loc) => ({
                    value: loc,
                    label: loc,
                  }))}
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-ink text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
            >
              Log usage
            </button>
          </form>

          <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Recent activity
              </h2>
              <Link
                href="/app/usage"
                className="text-xs font-semibold text-ink hover:text-copper"
              >
                Full log
              </Link>
            </div>

            {activity.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-outline-variant bg-surface-low/40 px-4 py-6 text-center text-xs text-slate">
                No activity yet. Log usage or add stock to see updates here.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-outline-variant/60">
                {activity.slice(0, 4).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-3 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate">
                        {entry.subtitle}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate tabular-nums">
                      {new Date(entry.dateIso).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom: My Inventory Preview Table */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
        <div className="flex flex-col gap-2 border-b border-outline-variant px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              My inventory
            </h2>
            <p className="text-xs text-slate">
              Showing key tracked supplies across {profile.organizationName}
            </p>
          </div>
          <Link
            href="/app/inventory"
            className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-copper"
          >
            Manage all {items.length} items
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate">
            No supplies tracked yet.{" "}
            <Link href="/app/inventory" className="font-semibold text-ink underline hover:text-copper">
              Add your first item
            </Link>{" "}
            to start tracking stock levels and reorder alerts.
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                <th className="px-6 py-3">Item</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-right">In stock</th>
                <th className="px-4 py-3 text-right">Reorder at</th>
                <th className="px-4 py-3 text-right">Est. days left</th>
                <th className="px-6 py-3 text-right">Last cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {filteredItems.slice(0, 6).map((item) => {
                const isLow = item.quantity <= item.reorderLevel;
                const days = estimateDaysLeft(item);
                return (
                  <tr key={item.id} className="hover:bg-surface-low/40">
                    <td className="px-6 py-3.5 font-semibold text-ink">
                      {item.name}
                    </td>
                    <td className="px-4 py-3.5 text-slate">{item.location}</td>
                    <td className="px-4 py-3.5 text-right">
                      <Badge
                        variant={
                          item.quantity === 0 && (item.loosePieces ?? 0) === 0
                            ? "error"
                            : isLow
                              ? "copper"
                              : "success"
                        }
                      >
                        {item.quantity === 0 && (item.loosePieces ?? 0) === 0
                          ? "Out of stock"
                          : formatStockBalance(item)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate tabular-nums">
                      {item.reorderLevel} {item.unit}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-graphite tabular-nums">
                      {days} days
                    </td>
                    <td className="px-6 py-3.5 text-right font-semibold text-ink tabular-nums">
                      {formatNaira(item.lastCost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </div>
  );
}
