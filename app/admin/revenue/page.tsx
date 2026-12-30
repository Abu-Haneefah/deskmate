"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  PackagePlus,
  ReceiptText,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/shared/ToastProvider";
import {
  loadFinancialSnapshot,
  type FinanceRange,
  type FinancialSnapshot,
} from "@/lib/finance";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

const RANGE_OPTIONS: Array<{ value: FinanceRange; label: string }> = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All time" },
];

export default function AdminRevenuePage() {
  const { toast } = useToast();
  const [range, setRange] = useState<FinanceRange>("all");
  const [snapshot, setSnapshot] = useState<FinancialSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (selectedRange: FinanceRange) => {
      setLoading(true);
      const data = await loadFinancialSnapshot(selectedRange);
      setSnapshot(data);
      if (data.error) {
        toast({
          title: "Could not load revenue data",
          description: data.error,
          variant: "error",
        });
      }
      setLoading(false);
    },
    [toast]
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load(range);
    }, 0);
    return () => window.clearTimeout(id);
  }, [range, load]);

  const netProfit = snapshot?.netProfit ?? 0;
  const isLoss = netProfit < 0;
  const cashFlow = snapshot?.netCashFlow ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Revenue &amp;{" "}
            <span className="italic font-normal text-copper">profit / loss</span>
          </>
        }
        description="Live breakdown of revenue, inventory restock spend, operational expenses, gross profit, and net profit or loss."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-[10px] border border-outline-variant bg-surface-lowest p-1">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRange(opt.value)}
                  className={cn(
                    "rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    range === opt.value
                      ? "bg-ink text-white"
                      : "text-on-surface-variant hover:text-ink"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void load(range)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-lowest px-3.5 text-xs font-semibold text-ink hover:bg-surface-low disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5 text-copper", loading && "animate-spin")} />
              Refresh
            </button>
          </div>
        }
      />

      {/* KPI Row */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Revenue (paid)"
          value={snapshot?.revenuePaid ?? 0}
          prefix="₦"
          badgeText={`${snapshot?.activeSalesCount ?? 0} sales`}
          badgeVariant="success"
          caption={`Balance due: ${formatNaira(snapshot?.balanceDue ?? 0)}`}
          icon={<Wallet className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Inventory spend"
          value={snapshot?.inventorySpend ?? 0}
          prefix="₦"
          badgeText="Restocks"
          badgeVariant="neutral"
          caption={`Stock value on hand: ${formatNaira(snapshot?.stockValueAtCost ?? 0)}`}
          icon={<PackagePlus className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Operational expenses"
          value={snapshot?.operationalExpenses ?? 0}
          prefix="₦"
          badgeText="OpEx"
          badgeVariant="copper"
          caption={`COGS on sold items: ${formatNaira(snapshot?.cogs ?? 0)}`}
          icon={<ArrowDownRight className="h-3.5 w-3.5" />}
        />
        <StatCard
          label={isLoss ? "Net loss" : "Net profit"}
          value={Math.abs(netProfit)}
          prefix={isLoss ? "-₦" : "₦"}
          badgeText={isLoss ? "Loss" : "Profit"}
          badgeVariant={isLoss ? "copper" : "success"}
          caption={`Gross profit: ${formatNaira(snapshot?.grossProfit ?? 0)} (${(snapshot?.grossMarginPct ?? 0).toFixed(1)}%)`}
          icon={
            isLoss ? (
              <TrendingDown className="h-3.5 w-3.5" />
            ) : (
              <TrendingUp className="h-3.5 w-3.5" />
            )
          }
        />
      </motion.section>

      {/* Graphs Row */}
      <section className="grid gap-5 xl:grid-cols-12">
        {/* Monthly Revenue vs Inventory Spend vs OpEx */}
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Revenue vs. spend
              </h2>
              <p className="text-xs text-slate">
                6-month comparison of paid revenue, inventory restocks, and OpEx
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ink" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-copper" />
                Inventory
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate" />
                OpEx
              </span>
            </div>
          </div>

          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={snapshot?.monthly ?? []}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDD6C7" strokeOpacity={0.65} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#7B7A8A", fontSize: 11, fontWeight: 500 }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatNaira(v, { compact: true })}
                  tick={{ fill: "#7B7A8A", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: "#EDE6D8", fillOpacity: 0.45 }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #DDD6C7",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#20202C",
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatNaira(Number(value ?? 0)),
                    name === "revenue"
                      ? "Revenue (paid)"
                      : name === "inventorySpend"
                        ? "Inventory spend"
                        : "Operational expenses",
                  ]}
                />
                <Bar dataKey="revenue" fill="#1C1A4A" radius={[5, 5, 0, 0]} maxBarSize={20} />
                <Bar dataKey="inventorySpend" fill="#C8744A" radius={[5, 5, 0, 0]} maxBarSize={20} />
                <Bar dataKey="opex" fill="#7B7A8A" radius={[5, 5, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Net Profit / Loss Trend */}
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-5">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Profit &amp; loss trend
            </h2>
            <p className="text-xs text-slate">
              Monthly net profit = Revenue − COGS − Operational expenses
            </p>
          </div>

          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={snapshot?.monthly ?? []}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C8744A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#C8744A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDD6C7" strokeOpacity={0.65} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#7B7A8A", fontSize: 11, fontWeight: 500 }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatNaira(v, { compact: true })}
                  tick={{ fill: "#7B7A8A", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #DDD6C7",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#20202C",
                  }}
                  formatter={(value: unknown) => [formatNaira(Number(value ?? 0)), "Net profit / loss"]}
                />
                <Area
                  type="monotone"
                  dataKey="netProfit"
                  stroke="#C8744A"
                  strokeWidth={2.5}
                  fill="url(#profitGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* P&L Statement + Timeline */}
      <section className="grid gap-5 xl:grid-cols-12">
        {/* Statement Card */}
        <div className="rounded-2xl border border-outline-variant bg-deep-ink p-6 text-ivory xl:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ivory">
                P&amp;L statement
              </h2>
              <p className="mt-0.5 text-xs text-ivory/60">
                Exact formula reconciliation for selected period
              </p>
            </div>
            <Badge variant={isLoss ? "error" : "copper"}>
              {isLoss ? "Net loss" : "Net profit"}
            </Badge>
          </div>

          <div className="mt-6 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-ivory/75">Revenue (paid)</span>
              <span className="font-semibold text-ivory tabular-nums">
                {formatNaira(snapshot?.revenuePaid ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-ivory/75">Less: Cost of items sold (COGS)</span>
              <span className="font-medium text-ivory/85 tabular-nums">
                −{formatNaira(snapshot?.cogs ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="font-semibold text-light-copper">Gross profit</span>
              <span className="font-semibold text-light-copper tabular-nums">
                {formatNaira(snapshot?.grossProfit ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-ivory/75">Less: Operational expenses</span>
              <span className="font-medium text-ivory/85 tabular-nums">
                −{formatNaira(snapshot?.operationalExpenses ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 text-sm">
              <span className="font-semibold text-ivory">
                {isLoss ? "Net loss" : "Net profit"}
              </span>
              <span
                className={cn(
                  "font-serif text-2xl font-semibold tabular-nums",
                  isLoss ? "text-rose-300" : "text-emerald-300"
                )}
              >
                {isLoss ? "−" : ""}
                {formatNaira(Math.abs(netProfit))}
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.05] p-3.5 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-ivory/65">Cash flow (Revenue − Inventory spend − OpEx)</span>
                <span className="font-semibold text-ivory tabular-nums">
                  {cashFlow < 0 ? "−" : ""}
                  {formatNaira(Math.abs(cashFlow))}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ivory/65">Total billed sales (incl. unpaid)</span>
                <span className="text-ivory/85 tabular-nums">
                  {formatNaira(snapshot?.grossBilled ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Chronological Timeline */}
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-7">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Financial timeline
              </h2>
              <p className="text-xs text-slate">
                Every sale, restock spend, and operational expense in order
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <Link href="/admin/sales" className="text-ink hover:text-copper">
                + Sale
              </Link>
              <Link href="/admin/expenses" className="text-ink hover:text-copper">
                + Expense
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-2.5">
              {[1, 2, 3, 4].map((k) => (
                <div key={k} className="h-12 animate-pulse rounded-xl bg-surface-low" />
              ))}
            </div>
          ) : (snapshot?.timeline.length ?? 0) === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-outline-variant bg-surface-low/40 px-5 py-10 text-center text-xs text-slate">
              No sales, restocks, or expenses recorded in this period yet.
            </div>
          ) : (
            <div className="mt-5 max-h-[360px] divide-y divide-outline-variant/60 overflow-y-auto pr-1">
              {snapshot?.timeline.slice(0, 40).map((item) => {
                const isInflow = item.amount >= 0;
                const Icon =
                  item.kind === "sale"
                    ? ReceiptText
                    : item.kind === "restock"
                      ? PackagePlus
                      : ArrowUpRight;

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          item.kind === "sale"
                            ? "bg-success-container text-success"
                            : item.kind === "restock"
                              ? "bg-copper-tint text-on-copper-tint"
                              : "bg-surface-low text-slate"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{item.title}</p>
                        <p className="truncate text-[11px] text-slate">
                          {item.subtitle} ·{" "}
                          {new Date(item.date).toLocaleDateString("en-NG", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 font-semibold tabular-nums",
                        isInflow ? "text-success" : "text-graphite"
                      )}
                    >
                      {isInflow ? "+" : "−"}
                      {formatNaira(Math.abs(item.amount))}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
