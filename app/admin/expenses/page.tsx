"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Select } from "@/components/ui/Select";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatNaira } from "@/lib/format";

interface ExpenseCategory {
  id: string;
  name: string;
}

interface ExpenseRow {
  id: string;
  title: string;
  categoryId: string | null;
  category: string;
  amount: number;
  date: string;
}

export default function AdminExpensesPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const [catRes, expRes] = await Promise.all([
        supabase.from("expense_categories").select("id, name").order("name"),
        supabase
          .from("expenses")
          .select("id, title, category_id, amount, incurred_on, created_at")
          .order("incurred_on", { ascending: false })
          .order("created_at", { ascending: false }),
      ]);

      if (catRes.error) {
        toast({
          title: "Could not load expense categories",
          description: catRes.error.message,
          variant: "error",
        });
      }
      if (expRes.error) {
        toast({
          title: "Could not load expenses",
          description: expRes.error.message,
          variant: "error",
        });
      }

      const cats = catRes.data ?? [];
      setCategories(cats);
      if (cats.length > 0) {
        setCategoryId((prev) => prev || cats[0].id);
      }

      const catNameMap = new Map(cats.map((c) => [c.id, c.name]));
      const rows: ExpenseRow[] = (expRes.data ?? []).map((e) => ({
        id: e.id,
        title: e.title,
        categoryId: e.category_id,
        category: e.category_id ? catNameMap.get(e.category_id) ?? "General" : "General",
        amount: Number(e.amount) || 0,
        date: e.incurred_on || e.created_at,
      }));
      setExpenses(rows);
    } catch (err) {
      toast({
        title: "Could not load expenses",
        description: err instanceof Error ? err.message : "Unexpected error.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadData]);

  const totalSpend = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const chartData = useMemo(
    () =>
      Object.entries(
        expenses.reduce<Record<string, number>>((acc, e) => {
          acc[e.category] = (acc[e.category] ?? 0) + e.amount;
          return acc;
        }, {})
      ).map(([cat, total]) => ({ category: cat, total })),
    [expenses]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.max(0, Number(amount) || 0);
    if (!numeric || !title.trim()) return;

    const selectedCatName =
      categories.find((c) => c.id === categoryId)?.name ?? "General";

    const ok = await confirm({
      title: "Record operating expense?",
      description:
        "This expense reduces net profit and cash flow in Overview and Revenue.",
      summary: [
        { label: "Title", value: title.trim() },
        { label: "Category", value: selectedCatName },
        { label: "Amount", value: formatNaira(numeric) },
      ],
      confirmLabel: "Save expense",
    });

    if (!ok) return;

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("expenses").insert({
        title: title.trim(),
        category_id: categoryId || null,
        amount: numeric,
        incurred_on: new Date().toISOString().slice(0, 10),
      });

      if (error) {
        toast({
          title: "Could not save expense",
          description: error.message,
          variant: "error",
        });
        return;
      }

      setTitle("");
      setAmount("");
      toast({
        title: "Expense recorded",
        description: `${formatNaira(numeric)} logged under ${selectedCatName}.`,
        variant: "copper",
      });
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: ExpenseRow) => {
    const ok = await confirm({
      title: `Delete "${row.title}"?`,
      description: "This removes the expense from Supabase and updates your P&L totals.",
      summary: [
        { label: "Category", value: row.category },
        { label: "Amount", value: formatNaira(row.amount) },
      ],
      confirmLabel: "Delete expense",
      variant: "danger",
    });
    if (!ok) return;

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.from("expenses").delete().eq("id", row.id);
    if (error) {
      toast({
        title: "Could not delete expense",
        description: error.message,
        variant: "error",
      });
      return;
    }

    toast({
      title: "Expense deleted",
      description: `${row.title} removed.`,
      variant: "info",
    });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Operating{" "}
            <span className="italic font-normal text-copper">expenses</span>
          </>
        }
        description={`Total logged spend: ${formatNaira(totalSpend)} across ${expenses.length} ${expenses.length === 1 ? "entry" : "entries"}.`}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 lg:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Spend by category
          </h2>
          {chartData.length === 0 ? (
            <div className="mt-4 flex h-[230px] items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-low/40 text-xs text-slate">
              No expense data yet — add an expense to see the breakdown.
            </div>
          ) : (
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDD6C7" strokeOpacity={0.65} />
                  <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fill: "#7B7A8A", fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tickFormatter={(v: number) => formatNaira(v, { compact: true })} tick={{ fill: "#7B7A8A", fontSize: 11 }} />
                  <Tooltip formatter={(value: unknown) => [formatNaira(Number(value ?? 0)), "Spend"]} />
                  <Bar dataKey="total" fill="#C8744A" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4 lg:col-span-5"
        >
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Add expense
          </h2>
          <div>
            <label className="block text-xs font-semibold text-graphite">Description</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Lekki delivery dispatch"
              className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-graphite">Category</label>
              <Select
                value={categoryId}
                onChange={setCategoryId}
                className="mt-1"
                options={
                  categories.length > 0
                    ? categories.map((c) => ({ value: c.id, label: c.name }))
                    : [{ value: "", label: "General" }]
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-graphite">Amount (₦)</label>
              <input
                required
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-ink text-xs font-semibold text-white hover:bg-deep-ink disabled:opacity-60 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-light-copper" />
            {saving ? "Saving…" : "Record expense"}
          </button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-2.5 rounded-2xl border border-outline-variant bg-surface-lowest p-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-11 animate-pulse rounded-xl bg-surface-low" />
          ))}
        </div>
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={<Plus className="h-5 w-5" />}
          title="No expenses recorded"
          description="Use the form above to record logistics, packaging, rent, software, or marketing spend."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                  <th className="px-5 py-3">Description</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {expenses.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-low/40">
                    <td className="px-5 py-3.5 font-semibold text-ink">{row.title}</td>
                    <td className="px-4 py-3.5 text-slate">{row.category}</td>
                    <td className="px-4 py-3.5 text-slate">
                      {new Date(row.date).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                      {formatNaira(row.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => void handleDelete(row)}
                        aria-label={`Delete ${row.title}`}
                        title="Delete expense"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate transition-colors hover:bg-error-container hover:text-error cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
