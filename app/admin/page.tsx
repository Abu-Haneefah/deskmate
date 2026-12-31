"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowDownRight,
  Download,
  FileSpreadsheet,
  PackagePlus,
  Settings2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/Badge";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import { useAdminProfile } from "@/features/admin/AdminProfileProvider";
import { loadFinancialSnapshot, type FinancialSnapshot } from "@/lib/finance";
import { formatNaira, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

export default function AdminDashboardPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { profile } = useAdminProfile();
  const firstName = profile.fullName.trim().split(" ")[0] || "Admin";
  const [finance, setFinance] = useState<FinancialSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    void loadFinancialSnapshot("all").then((data) => {
      if (!active) return;
      setFinance(data);
      if (data.error) {
        toast({
          title: "Could not load financial summary",
          description: data.error,
          variant: "error",
        });
      }
    });
    return () => {
      active = false;
    };
  }, [toast]);

  const revenuePaid = finance?.revenuePaid ?? 0;
  const inventorySpend = finance?.inventorySpend ?? 0;
  const operationalExpenses = finance?.operationalExpenses ?? 0;
  const cogs = finance?.cogs ?? 0;
  const grossProfit = finance?.grossProfit ?? 0;
  const netProfit = finance?.netProfit ?? 0;
  const isLoss = netProfit < 0;
  const netCashFlow = finance?.netCashFlow ?? 0;
  const stockValue = finance?.stockValueAtCost ?? 0;
  const lowStockCount = finance?.lowStockCount ?? 0;

  const chartData = (finance?.monthly ?? []).map((m) => ({
    month: m.label,
    revenue: m.revenue,
    expenses: m.inventorySpend + m.opex,
  }));

  const handleExportCsv = async () => {
    const ok = await confirm({
      title: "Export operations report (CSV)",
      description:
        "Download the live summary of revenue, inventory spend, operational expenses, COGS, and profit/loss.",
      summary: [
        { label: "Revenue (paid)", value: formatNaira(revenuePaid) },
        { label: "Inventory spend", value: formatNaira(inventorySpend) },
        { label: "Operational expenses", value: formatNaira(operationalExpenses) },
        { label: isLoss ? "Net loss" : "Net profit", value: formatNaira(netProfit) },
      ],
      confirmLabel: "Export CSV",
    });

    if (!ok) return;

    const rows = [
      ["Metric", "Amount (NGN)"],
      ["Revenue (paid)", revenuePaid],
      ["Total billed sales", finance?.grossBilled ?? 0],
      ["Balance due", finance?.balanceDue ?? 0],
      ["Cost of items sold (COGS)", cogs],
      ["Gross profit", grossProfit],
      ["Operational expenses", operationalExpenses],
      [isLoss ? "Net loss" : "Net profit", netProfit],
      ["Inventory spend (restocks)", inventorySpend],
      ["Net cash flow", netCashFlow],
      ["Stock value (at cost)", stockValue],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deskmate-overview-summary.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: "CSV exported",
      description: "Financial summary downloaded.",
      variant: "copper",
    });
  };

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[42px]">
            Good morning,{" "}
            <span className="italic font-normal text-copper">{firstName}</span>
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Lagos Operations · Live revenue, inventory spend, expenses, and profit / loss
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Link
            href="/admin/revenue"
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-ink px-3.5 text-xs font-semibold text-white transition-colors hover:bg-deep-ink"
          >
            <TrendingUp className="h-3.5 w-3.5 text-light-copper" />
            Revenue &amp; P&amp;L
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-outline-variant bg-surface-lowest px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-low cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-copper" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Primary KPI Row (exact formulas) */}
      <motion.section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
      >
        <StatCard
          label="Revenue (paid)"
          value={revenuePaid}
          prefix="₦"
          badgeText={`${finance?.activeSalesCount ?? 0} sales`}
          badgeVariant="success"
          caption={`Balance due: ${formatNaira(finance?.balanceDue ?? 0)}`}
          icon={<Wallet className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Inventory spend"
          value={inventorySpend}
          prefix="₦"
          badgeText="Restocks"
          badgeVariant="neutral"
          caption={`COGS on sold items: ${formatNaira(cogs)}`}
          icon={<PackagePlus className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Operational expenses"
          value={operationalExpenses}
          prefix="₦"
          badgeText="OpEx"
          badgeVariant="copper"
          caption={`Total cash out: ${formatNaira(inventorySpend + operationalExpenses)}`}
          icon={<ArrowDownRight className="h-3.5 w-3.5" />}
        />
        <StatCard
          label={isLoss ? "Net loss" : "Net profit"}
          value={Math.abs(netProfit)}
          prefix={isLoss ? "-₦" : "₦"}
          badgeText={isLoss ? "Loss" : "Profit"}
          badgeVariant={isLoss ? "copper" : "success"}
          caption={`Gross profit: ${formatNaira(grossProfit)}`}
          icon={
            isLoss ? (
              <TrendingDown className="h-3.5 w-3.5" />
            ) : (
              <TrendingUp className="h-3.5 w-3.5" />
            )
          }
        />
      </motion.section>

      {/* Secondary Metric Strip */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-lowest px-4 py-3">
          <span className="text-xs font-medium text-on-surface-variant">
            Gross profit
          </span>
          <span className="text-sm font-semibold text-ink tabular-nums">
            {formatNaira(grossProfit)}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-lowest px-4 py-3">
          <span className="text-xs font-medium text-on-surface-variant">
            Net cash flow
          </span>
          <span
            className={cn(
              "text-sm font-semibold tabular-nums",
              netCashFlow < 0 ? "text-error" : "text-ink"
            )}
          >
            {netCashFlow < 0 ? "−" : ""}
            {formatNaira(Math.abs(netCashFlow))}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-lowest px-4 py-3">
          <span className="text-xs font-medium text-on-surface-variant">
            Stock value (cost)
          </span>
          <span className="text-sm font-semibold text-ink tabular-nums">
            {formatNaira(stockValue)}
          </span>
        </div>

        <Link
          href="/admin/products"
          className="flex items-center justify-between rounded-xl border border-copper/35 bg-copper-tint/65 px-4 py-3 transition-colors hover:bg-copper-tint"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-copper-tint">
            <span className="h-1.5 w-1.5 rounded-full bg-copper animate-copper-pulse" />
            Low stock alerts
          </span>
          <span className="text-sm font-semibold text-on-copper-tint tabular-nums">
            {formatNumber(lowStockCount)} {lowStockCount === 1 ? "item" : "items"}
          </span>
        </Link>
      </section>

      {/* Middle Row: Chart + Low Stock Watchlist */}
      <section className="grid gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Revenue vs. spend
              </h2>
              <p className="text-xs text-slate">
                6-month paid revenue vs. inventory restocks &amp; operational expenses
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ink" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-copper" />
                Inventory &amp; OpEx
              </span>
            </div>
          </div>
          <RevenueChart data={chartData} />
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl font-semibold leading-tight text-ink">
                  Low-stock watchlist
                </h2>
                <p className="mt-1 text-xs text-slate">
                  Threshold: 5 units (lowest bar pulses)
                </p>
              </div>
              <Badge variant="copper">{lowStockCount} alerts</Badge>
            </div>

            {(finance?.lowStockItems.length ?? 0) === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-outline-variant bg-surface-low/40 px-4 py-8 text-center text-xs text-slate">
                All active variants are above their reorder thresholds.
              </div>
            ) : (
            <div className="mt-6 space-y-4">
              {finance?.lowStockItems.map((item) => {
                const ratio = Math.min(100, Math.round((item.remaining / Math.max(item.threshold * 2, 6)) * 100));
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-graphite">
                        {item.name}
                      </span>
                      <span className="shrink-0 font-medium text-slate tabular-nums">
                        {item.remaining} left
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-low">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${ratio}%` }}
                        transition={{ duration: 0.75, ease: MOTION.ease.paper }}
                        className={cn(
                          "h-full rounded-full",
                          item.isLowest
                            ? "bg-copper animate-copper-pulse"
                            : "bg-copper/75"
                        )}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-outline-variant/60 pt-4">
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-ink transition-colors hover:text-copper"
            >
              Open stock sheet
            </Link>
            <Link
              href="/admin/products"
              className="inline-flex h-9 items-center justify-center rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink"
            >
              Restock items
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom Row: Recent Sales Table + Audit Log */}
      <section className="grid gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-7">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Recent sales &amp; receipts
              </h2>
              <p className="text-xs text-slate">
                Live sales from Supabase synced to your P&amp;L
              </p>
            </div>
            <Link
              href="/admin/receipts"
              className="text-xs font-semibold text-ink transition-colors hover:text-copper"
            >
              View all
            </Link>
          </div>

          {(finance?.recentSales.length ?? 0) === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-outline-variant bg-surface-low/40 px-4 py-8 text-center text-xs text-slate">
              No sales recorded yet. Use{" "}
              <Link href="/admin/sales" className="font-semibold text-ink underline">
                Record sale
              </Link>{" "}
              to add your first transaction.
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-outline-variant/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                    <th className="py-2.5 pr-4">Receipt</th>
                    <th className="py-2.5 pr-4">Customer</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50 text-xs">
                  {finance?.recentSales.map((sale) => (
                    <tr
                      key={sale.id}
                      className="transition-colors hover:bg-surface-low/60"
                    >
                      <td className="py-3.5 pr-4 font-semibold text-ink tabular-nums">
                        {sale.receipt}
                      </td>
                      <td className="py-3.5 pr-4 text-graphite">{sale.customer}</td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={sale.status === "Paid" ? "success" : "warning"}>
                          {sale.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-right font-semibold text-ink tabular-nums">
                        {formatNaira(sale.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Admin audit log
                </h2>
                <p className="text-xs text-slate">
                  Recent confirmed actions by owner
                </p>
              </div>
              <Link
                href="/admin/analytics"
                className="text-xs font-semibold text-ink transition-colors hover:text-copper"
              >
                Full log
              </Link>
            </div>

            {(finance?.auditLogs.length ?? 0) === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-outline-variant bg-surface-low/40 px-4 py-8 text-center text-xs text-slate">
                No admin audit events recorded yet.
              </div>
            ) : (
            <div className="mt-5 divide-y divide-outline-variant/50">
              {finance?.auditLogs.map((entry) => {
                const Icon =
                  entry.type === "sale"
                    ? AlertTriangle
                    : entry.type === "inventory"
                      ? FileSpreadsheet
                      : Settings2;

                return (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-low text-copper">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          {entry.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate">
                          {entry.detail}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate tabular-nums">
                      {entry.time}
                    </span>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-outline-variant/80 bg-surface-low px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-on-surface-variant">
              <ShieldCheck className="h-4 w-4 text-copper" />
              Confirmation guard active on all writes
            </span>
            <span className="font-semibold text-ink">Enabled</span>
          </div>
        </div>
      </section>
    </div>
  );
}
