"use client";

import { useCallback, useEffect, useState } from "react";
import { Ban, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import {
  PremiumReceipt,
  type ReceiptData,
} from "@/components/receipts/PremiumReceipt";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatNaira } from "@/lib/format";

export default function AdminReceiptsPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [receipts, setReceipts] = useState<Array<ReceiptData & { saleId: string }>>([]);
  const [selectedNumber, setSelectedNumber] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const loadReceipts = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const [salesRes, ordersRes, invoicesRes] = await Promise.all([
        supabase
          .from("sales")
          .select(
            "id, receipt_number, receipt_token, customer_name, subtotal, total_amount, amount_paid, payment_status, status, sold_at, sale_items(product_name_snapshot, variant_label_snapshot, quantity, unit_price_snapshot)"
          )
          .order("sold_at", { ascending: false }),
        supabase
          .from("customer_orders")
          .select("receipt_token, delivery_location, items"),
        supabase
          .from("invoices")
          .select("receipt_token, customer_address, items"),
      ]);

      if (salesRes.error) {
        toast({
          title: "Could not load receipts",
          description: salesRes.error.message,
          variant: "error",
        });
        setReceipts([]);
        return;
      }

      const orderItemsByToken = new Map<
        string,
        { location?: string | null; items: Array<{ name: string; unit?: string; quantity: number; unitPrice: number }> }
      >();
      for (const ord of ordersRes.data ?? []) {
        if (!ord.receipt_token) continue;
        orderItemsByToken.set(ord.receipt_token, {
          location: ord.delivery_location,
          items: Array.isArray(ord.items) ? ord.items : [],
        });
      }

      const invoiceItemsByToken = new Map<
        string,
        { location?: string | null; items: Array<{ name: string; unit?: string; quantity: number; unitPrice: number }> }
      >();
      for (const inv of invoicesRes.data ?? []) {
        if (!inv.receipt_token) continue;
        invoiceItemsByToken.set(inv.receipt_token, {
          location: inv.customer_address,
          items: Array.isArray(inv.items) ? inv.items : [],
        });
      }

      const mapped = (salesRes.data ?? []).map((row) => {
        const rawItems = Array.isArray(row.sale_items) ? row.sale_items : [];
        const ordFallback = row.receipt_token
          ? orderItemsByToken.get(row.receipt_token)
          : undefined;
        const invFallback = row.receipt_token
          ? invoiceItemsByToken.get(row.receipt_token)
          : undefined;

        const items =
          rawItems.length > 0
            ? rawItems.map((it) => ({
                name: it.product_name_snapshot,
                packSize: it.variant_label_snapshot,
                quantity: Number(it.quantity) || 1,
                unitPrice: Number(it.unit_price_snapshot) || 0,
              }))
            : (ordFallback?.items ?? invFallback?.items ?? []).map((it) => ({
                name: it.name,
                packSize: it.unit || "Unit",
                quantity: Number(it.quantity) || 1,
                unitPrice: Number(it.unitPrice) || 0,
              }));

        return {
          saleId: row.id,
          receiptNumber: row.receipt_number,
          verificationToken: row.receipt_token,
          customerName: row.customer_name,
          customerLocation:
            ordFallback?.location || invFallback?.location || "Lagos, Nigeria",
          issuedDate: new Date(row.sold_at).toLocaleString("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          paymentMethod: "Bank transfer",
          status:
            row.status === "void"
              ? ("VOID" as const)
              : row.payment_status === "paid"
                ? ("Paid" as const)
                : ("Balance due" as const),
          subtotal: Number(row.subtotal) || 0,
          totalAmount: Number(row.total_amount) || 0,
          amountPaid: Number(row.amount_paid) || 0,
          items,
        };
      });

      setReceipts(mapped);
      if (mapped.length > 0) {
        setSelectedNumber((prev) => prev || mapped[0].receiptNumber);
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadReceipts();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadReceipts]);

  const selected =
    receipts.find((r) => r.receiptNumber === selectedNumber) ?? receipts[0] ?? null;

  const handleVoid = async (row: ReceiptData & { saleId: string }) => {
    const ok = await confirm({
      title: `Void receipt ${row.receiptNumber}?`,
      description:
        "Voiding permanently marks this receipt VOID in Supabase and updates Revenue & Overview totals.",
      summary: [
        { label: "Customer", value: row.customerName },
        { label: "Amount", value: formatNaira(row.totalAmount) },
      ],
      confirmLabel: "Void receipt",
      variant: "danger",
      typeToConfirm: "VOID",
    });

    if (!ok) return;

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("sales")
      .update({ status: "void", voided_at: new Date().toISOString() })
      .eq("id", row.saleId);

    if (error) {
      toast({
        title: "Could not void receipt",
        description: error.message,
        variant: "error",
      });
      return;
    }

    setReceipts((prev) =>
      prev.map((r) =>
        r.saleId === row.saleId ? { ...r, status: "VOID" } : r
      )
    );
    toast({
      title: `Receipt ${row.receiptNumber} voided`,
      description: "Receipt marked VOID in Supabase.",
      variant: "error",
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Branded{" "}
            <span className="italic font-normal text-copper">receipts</span>
          </>
        }
        description="Live QR-verified DM-YYYY receipts from Supabase with PNG, PDF, JSON downloads, and WhatsApp sharing."
      />

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-outline-variant bg-surface-lowest p-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-14 animate-pulse rounded-xl bg-surface-low" />
          ))}
        </div>
      ) : !selected ? (
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" />}
          title="No receipts issued yet"
          description="Record a sale or convert a paid invoice to generate your first QR-verified receipt."
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest xl:col-span-5">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {receipts.map((row) => (
                  <tr
                    key={row.receiptNumber}
                    onClick={() => setSelectedNumber(row.receiptNumber)}
                    className={`cursor-pointer transition-colors ${
                      selected.receiptNumber === row.receiptNumber
                        ? "bg-copper-tint/45"
                        : "hover:bg-surface-low/50"
                    }`}
                  >
                    <td className="px-4 py-3.5 font-semibold text-ink tabular-nums">
                      {row.receiptNumber}
                    </td>
                    <td className="px-3 py-3.5 text-graphite truncate max-w-[140px]">
                      {row.customerName}
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge
                        variant={
                          row.status === "VOID"
                            ? "error"
                            : row.status === "Paid"
                              ? "success"
                              : "warning"
                        }
                      >
                        {row.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                      {formatNaira(row.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 xl:col-span-7">
            <PremiumReceipt receipt={selected} showActions compact />

            {selected.status !== "VOID" && (
              <button
                type="button"
                onClick={() => void handleVoid(selected)}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-error/25 text-xs font-semibold text-error transition-colors hover:bg-error-container/50 cursor-pointer"
              >
                <Ban className="h-3.5 w-3.5" />
                Void receipt
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
