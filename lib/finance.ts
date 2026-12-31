import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type FinanceRange = "7d" | "30d" | "90d" | "all";

export interface MonthlyFinancePoint {
  key: string;
  label: string;
  revenue: number;
  cogs: number;
  inventorySpend: number;
  opex: number;
  expenses: number; // inventorySpend + opex
  netProfit: number; // revenue - cogs - opex
}

export interface TimelineEntry {
  id: string;
  date: string; // ISO
  kind: "sale" | "expense" | "restock";
  title: string;
  subtitle: string;
  amount: number; // positive for inflow, negative for outflow
}

export interface RecentSaleSummary {
  id: string;
  receipt: string;
  customer: string;
  status: string;
  amount: number;
  soldAt: string;
}

export interface LowStockWatchItem {
  id: string;
  name: string;
  remaining: number;
  threshold: number;
  isLowest: boolean;
}

export interface AuditLogSummary {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: string;
}

export interface FinancialSnapshot {
  range: FinanceRange;
  activeSalesCount: number;
  revenuePaid: number;
  grossBilled: number;
  balanceDue: number;
  cogs: number;
  inventorySpend: number;
  operationalExpenses: number;
  totalCashOut: number; // inventorySpend + operationalExpenses
  grossProfit: number; // revenuePaid - cogs
  netProfit: number; // revenuePaid - cogs - operationalExpenses
  netCashFlow: number; // revenuePaid - inventorySpend - operationalExpenses
  grossMarginPct: number;
  stockValueAtCost: number;
  lowStockCount: number;
  lowStockItems: LowStockWatchItem[];
  auditLogs: AuditLogSummary[];
  monthly: MonthlyFinancePoint[];
  timeline: TimelineEntry[];
  recentSales: RecentSaleSummary[];
  error?: string;
}

function getRangeCutoff(range: FinanceRange): number | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(date: Date): string {
  return date.toLocaleString("en-NG", { month: "short", year: "2-digit" });
}

function buildLastSixMonths(): MonthlyFinancePoint[] {
  const now = new Date();
  const points: MonthlyFinancePoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    points.push({
      key: monthKey(d),
      label: monthLabel(d),
      revenue: 0,
      cogs: 0,
      inventorySpend: 0,
      opex: 0,
      expenses: 0,
      netProfit: 0,
    });
  }
  return points;
}

export async function loadFinancialSnapshot(
  range: FinanceRange = "all"
): Promise<FinancialSnapshot> {
  const emptyMonthly = buildLastSixMonths();
  const base: FinancialSnapshot = {
    range,
    activeSalesCount: 0,
    revenuePaid: 0,
    grossBilled: 0,
    balanceDue: 0,
    cogs: 0,
    inventorySpend: 0,
    operationalExpenses: 0,
    totalCashOut: 0,
    grossProfit: 0,
    netProfit: 0,
    netCashFlow: 0,
    grossMarginPct: 0,
    stockValueAtCost: 0,
    lowStockCount: 0,
    lowStockItems: [],
    auditLogs: [],
    monthly: emptyMonthly,
    timeline: [],
    recentSales: [],
  };

  try {
    const supabase = createSupabaseBrowserClient();
    const cutoff = getRangeCutoff(range);

    const [salesRes, expensesRes, movementsRes, variantsRes, auditRes] = await Promise.all([
      supabase
        .from("sales")
        .select(
          "id, receipt_number, customer_name, total_amount, amount_paid, total_cogs, status, payment_status, sold_at"
        )
        .order("sold_at", { ascending: false }),
      supabase
        .from("expenses")
        .select("id, title, amount, incurred_on, note, created_at")
        .order("incurred_on", { ascending: false }),
      supabase
        .from("stock_movements")
        .select("id, movement_type, quantity_delta, unit_cost, note, created_at")
        .eq("movement_type", "restock")
        .order("created_at", { ascending: false }),
      supabase
        .from("product_variants")
        .select("id, label, cost_price, stock_quantity, low_stock_threshold, is_active, products(name)"),
      supabase
        .from("audit_logs")
        .select("id, action, entity_type, summary, created_at")
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

    const firstError =
      salesRes.error?.message ||
      expensesRes.error?.message ||
      movementsRes.error?.message ||
      variantsRes.error?.message;

    if (firstError) {
      return { ...base, error: firstError };
    }

    const monthMap = new Map<string, MonthlyFinancePoint>();
    for (const p of emptyMonthly) monthMap.set(p.key, p);

    const timeline: TimelineEntry[] = [];
    const recentSales: RecentSaleSummary[] = [];

    let activeSalesCount = 0;
    let revenuePaid = 0;
    let grossBilled = 0;
    let balanceDue = 0;
    let cogs = 0;

    for (const sale of salesRes.data ?? []) {
      if (sale.status === "void") continue;
      const dt = new Date(sale.sold_at);
      const ts = dt.getTime();
      const paid = Number(sale.amount_paid) || 0;
      const total = Number(sale.total_amount) || 0;
      const saleCogs = Number(sale.total_cogs) || 0;

      const bucket = monthMap.get(monthKey(dt));
      if (bucket) {
        bucket.revenue += paid;
        bucket.cogs += saleCogs;
      }

      if (recentSales.length < 6) {
        recentSales.push({
          id: sale.id,
          receipt: sale.receipt_number,
          customer: sale.customer_name,
          status:
            sale.payment_status === "paid"
              ? "Paid"
              : sale.payment_status === "partial"
                ? "Partial"
                : "Unpaid",
          amount: total,
          soldAt: sale.sold_at,
        });
      }

      if (cutoff !== null && ts < cutoff) continue;

      activeSalesCount += 1;
      revenuePaid += paid;
      grossBilled += total;
      balanceDue += Math.max(total - paid, 0);
      cogs += saleCogs;

      timeline.push({
        id: `sale-${sale.id}`,
        date: sale.sold_at,
        kind: "sale",
        title: `Sale · ${sale.receipt_number}`,
        subtitle: `${sale.customer_name} (${sale.payment_status})`,
        amount: paid,
      });
    }

    let operationalExpenses = 0;
    for (const exp of expensesRes.data ?? []) {
      const dateStr = exp.incurred_on || exp.created_at;
      const dt = new Date(dateStr);
      const ts = dt.getTime();
      const amt = Number(exp.amount) || 0;

      const bucket = monthMap.get(monthKey(dt));
      if (bucket) {
        bucket.opex += amt;
      }

      if (cutoff !== null && ts < cutoff) continue;

      operationalExpenses += amt;
      timeline.push({
        id: `exp-${exp.id}`,
        date: dateStr,
        kind: "expense",
        title: exp.title,
        subtitle: exp.note?.trim() || "Operational expense",
        amount: -amt,
      });
    }

    let inventorySpend = 0;
    for (const mv of movementsRes.data ?? []) {
      const dt = new Date(mv.created_at);
      const ts = dt.getTime();
      const qty = Math.max(0, Number(mv.quantity_delta) || 0);
      const unitCost = Math.max(0, Number(mv.unit_cost) || 0);
      const spend = qty * unitCost;
      if (spend <= 0) continue;

      const bucket = monthMap.get(monthKey(dt));
      if (bucket) {
        bucket.inventorySpend += spend;
      }

      if (cutoff !== null && ts < cutoff) continue;

      inventorySpend += spend;
      timeline.push({
        id: `mv-${mv.id}`,
        date: mv.created_at,
        kind: "restock",
        title: `Inventory restock (+${qty})`,
        subtitle: mv.note?.trim() || `Unit cost ₦${unitCost.toLocaleString("en-NG")}`,
        amount: -spend,
      });
    }

    let stockValueAtCost = 0;
    let lowStockCount = 0;
    const rawLowItems: Array<{ id: string; name: string; remaining: number; threshold: number }> = [];
    for (const v of variantsRes.data ?? []) {
      if (!v.is_active) continue;
      const qty = Math.max(0, Number(v.stock_quantity) || 0);
      const cost = Math.max(0, Number(v.cost_price) || 0);
      const threshold = v.low_stock_threshold ?? 5;
      stockValueAtCost += qty * cost;
      if (qty <= threshold) {
        lowStockCount += 1;
        const prod = v.products as { name?: string } | Array<{ name?: string }> | null;
        const prodName = Array.isArray(prod) ? prod[0]?.name : prod?.name;
        rawLowItems.push({
          id: v.id,
          name: prodName ? `${prodName} (${v.label})` : v.label,
          remaining: qty,
          threshold,
        });
      }
    }
    rawLowItems.sort((a, b) => a.remaining - b.remaining);
    const lowStockItems: LowStockWatchItem[] = rawLowItems
      .slice(0, 5)
      .map((item, idx) => ({ ...item, isLowest: idx === 0 }));

    const auditLogs: AuditLogSummary[] = (auditRes.data ?? []).map((entry) => ({
      id: entry.id,
      title: entry.action,
      detail: entry.summary,
      type: entry.entity_type,
      time: new Date(entry.created_at).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
      }),
    }));

    const monthly = Array.from(monthMap.values()).map((m) => ({
      ...m,
      expenses: m.inventorySpend + m.opex,
      netProfit: m.revenue - m.cogs - m.opex,
    }));

    timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const grossProfit = revenuePaid - cogs;
    const netProfit = grossProfit - operationalExpenses;
    const totalCashOut = inventorySpend + operationalExpenses;
    const netCashFlow = revenuePaid - totalCashOut;
    const grossMarginPct = revenuePaid > 0 ? (grossProfit / revenuePaid) * 100 : 0;

    return {
      range,
      activeSalesCount,
      revenuePaid,
      grossBilled,
      balanceDue,
      cogs,
      inventorySpend,
      operationalExpenses,
      totalCashOut,
      grossProfit,
      netProfit,
      netCashFlow,
      grossMarginPct,
      stockValueAtCost,
      lowStockCount,
      lowStockItems,
      auditLogs,
      monthly,
      timeline,
      recentSales,
    };
  } catch (err) {
    return {
      ...base,
      error: err instanceof Error ? err.message : "Failed to load financial metrics.",
    };
  }
}
