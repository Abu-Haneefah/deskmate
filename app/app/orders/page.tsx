"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Eye, FileText, Plus, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import {
  PremiumInvoice,
  type InvoiceData,
  type InvoiceLineItem,
} from "@/components/invoices/PremiumInvoice";
import { PlaceOrderModal } from "@/components/customer/PlaceOrderModal";
import { useCustomerPortal } from "@/features/customer/CustomerPortalProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

interface LiveReceiptRow {
  id: string;
  receiptNumber: string;
  receiptToken: string | null;
  dateIso: string;
  totalAmount: number;
  status: string;
}

export default function CustomerOrdersPage() {
  const { orders, profile } = useCustomerPortal();
  const [tab, setTab] = useState<"all" | "invoices" | "receipts">("all");
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [liveReceipts, setLiveReceipts] = useState<LiveReceiptRow[]>([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let active = true;
    const timer = window.setTimeout(() => {
      const supabase = createSupabaseBrowserClient();
      void Promise.all([
        supabase
          .from("invoices")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("sales")
          .select("id, receipt_number, receipt_token, sold_at, total_amount, payment_status, status")
          .order("sold_at", { ascending: false }),
        supabase
          .from("customer_orders")
          .select("id, order_ref, created_at, total_amount, status, receipt_number, receipt_token")
          .order("created_at", { ascending: false }),
      ]).then(([invRes, salesRes, ordRes]) => {
        if (!active) return;
        if (!invRes.error && invRes.data) {
          const mappedInv: InvoiceData[] = invRes.data.map((row) => ({
            id: row.id,
            invoiceNumber: row.invoice_number,
            customerName: row.customer_name,
            customerType: row.customer_type,
            customerPhone: row.customer_phone,
            customerEmail: row.customer_email,
            customerAddress: row.customer_address,
            issuedAt: row.created_at,
            dueDate: row.due_date,
            items: Array.isArray(row.items) ? (row.items as InvoiceLineItem[]) : [],
            subtotal: Number(row.subtotal) || 0,
            discountAmount: Number(row.discount_amount) || 0,
            totalAmount: Number(row.total_amount) || 0,
            status: row.status as InvoiceData["status"],
            note: row.note,
            receiptNumber: row.receipt_number,
            receiptToken: row.receipt_token,
          }));
          setInvoices(mappedInv);
          if (mappedInv.length > 0) setSelectedInvoiceId(mappedInv[0].id);
        }

        const combined: LiveReceiptRow[] = [];
        if (!salesRes.error && salesRes.data) {
          for (const s of salesRes.data) {
            if (s.status === "void") continue;
            combined.push({
              id: s.id,
              receiptNumber: s.receipt_number,
              receiptToken: s.receipt_token,
              dateIso: s.sold_at,
              totalAmount: Number(s.total_amount) || 0,
              status:
                s.payment_status === "paid"
                  ? "Paid"
                  : s.payment_status === "partial"
                    ? "Partial"
                    : "Unpaid",
            });
          }
        }
        if (!ordRes.error && ordRes.data) {
          for (const o of ordRes.data) {
            combined.push({
              id: o.id,
              receiptNumber: o.receipt_number || o.order_ref,
              receiptToken: o.receipt_token ?? null,
              dateIso: o.created_at,
              totalAmount: Number(o.total_amount) || 0,
              status:
                o.status === "in_transit"
                  ? "In transit"
                  : o.status.charAt(0).toUpperCase() + o.status.slice(1),
            });
          }
        }
        setLiveReceipts(combined);
      });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const allReceipts = useMemo<LiveReceiptRow[]>(() => {
    const seen = new Set(liveReceipts.map((r) => r.receiptNumber));
    const localOnly: LiveReceiptRow[] = orders
      .filter((o) => !seen.has(o.receiptNumber))
      .map((o) => ({
        id: o.id,
        receiptNumber: o.receiptNumber,
        receiptToken: o.receiptToken ?? null,
        dateIso: o.dateIso,
        totalAmount: o.totalAmount,
        status: o.status,
      }));
    return [...liveReceipts, ...localOnly];
  }, [liveReceipts, orders]);

  const selectedInvoice =
    invoices.find((i) => i.id === selectedInvoiceId) ?? invoices[0] ?? null;

  const showInvoices = tab === "all" || tab === "invoices";
  const showReceipts = tab === "all" || tab === "receipts";

  const isEmpty =
    (tab === "all" && invoices.length === 0 && allReceipts.length === 0) ||
    (tab === "invoices" && invoices.length === 0) ||
    (tab === "receipts" && allReceipts.length === 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Invoices &amp;{" "}
            <span className="italic font-normal text-copper">receipts</span>
          </>
        }
        description={`Official invoices and QR-verified receipts generated for ${profile.organizationName}.`}
        actions={
          <button
            type="button"
            onClick={() => setOrderModalOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
          >
            <Plus className="h-4 w-4 text-light-copper" />
            Place new order
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all" as const, label: `All (${invoices.length + allReceipts.length})` },
          { key: "invoices" as const, label: `Invoices (${invoices.length})` },
          { key: "receipts" as const, label: `Receipts (${allReceipts.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              tab === item.key
                ? "bg-ink text-white"
                : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isEmpty ? (
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" />}
          title={
            tab === "invoices"
              ? "No invoices yet"
              : tab === "receipts"
                ? "No receipts yet"
                : "No invoices or receipts yet"
          }
          description="Invoices and verified QR receipts issued by Deskmate for your school or organization will appear here."
          action={
            <button
              type="button"
              onClick={() => setOrderModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
            >
              <Plus className="h-4 w-4 text-light-copper" />
              Place an order
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Invoices Section */}
          {showInvoices && invoices.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Invoices
              </h2>
              <div className="grid gap-5 xl:grid-cols-12">
                <div className="space-y-2.5 xl:col-span-4">
                  {invoices.map((inv) => {
                    const active = selectedInvoice?.id === inv.id;
                    return (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => setSelectedInvoiceId(inv.id)}
                        className={cn(
                          "w-full rounded-2xl border p-4 text-left transition-all cursor-pointer",
                          active
                            ? "border-ink bg-surface-lowest shadow-[0_10px_24px_-16px_rgba(23,21,59,0.28)]"
                            : "border-outline-variant bg-surface-lowest/70 hover:border-copper/45"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink tabular-nums">
                              <FileText className="h-3.5 w-3.5 text-copper" />
                              {inv.invoiceNumber}
                            </p>
                            <p className="mt-1 text-[11px] text-slate">
                              {new Date(inv.issuedAt).toLocaleDateString("en-NG", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                          <Badge
                            variant={
                              inv.status === "paid"
                                ? "success"
                                : inv.status === "overdue" || inv.status === "cancelled"
                                  ? "error"
                                  : "copper"
                            }
                          >
                            {inv.status}
                          </Badge>
                        </div>
                        <p className="mt-3 text-right font-semibold text-ink tabular-nums">
                          {formatNaira(inv.totalAmount)}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <div className="xl:col-span-8">
                  {selectedInvoice && <PremiumInvoice invoice={selectedInvoice} />}
                </div>
              </div>
            </section>
          )}

          {/* Receipts Section */}
          {showReceipts && allReceipts.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Receipts &amp; orders
              </h2>
              <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                        <th className="px-5 py-3">Receipt / Order #</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-5 py-3 text-right">View</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/60">
                      {allReceipts.map((r) => (
                        <tr key={r.id} className="hover:bg-surface-low/40">
                          <td className="px-5 py-4 font-semibold text-ink tabular-nums">
                            <span className="inline-flex items-center gap-2">
                              <ReceiptText className="h-3.5 w-3.5 text-copper" />
                              {r.receiptNumber}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-slate">
                            {new Date(r.dateIso).toLocaleDateString("en-NG", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <Badge
                              variant={
                                r.status === "Paid" || r.status === "Delivered"
                                  ? "success"
                                  : r.status === "Cancelled"
                                    ? "error"
                                    : r.status === "In transit" || r.status === "Processing"
                                      ? "copper"
                                      : "warning"
                              }
                            >
                              {r.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 text-right font-semibold text-ink tabular-nums">
                            {formatNaira(r.totalAmount)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            {r.receiptToken ? (
                              <Link
                                href={`/receipts/${r.receiptToken}`}
                                title="View receipt"
                                aria-label={`View receipt ${r.receiptNumber}`}
                                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-outline-variant bg-surface-low px-3 text-[11px] font-semibold text-ink hover:bg-sand"
                              >
                                <Eye className="h-3.5 w-3.5 text-copper" />
                                View
                                <ExternalLink className="h-3 w-3 text-slate" />
                              </Link>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate">
                                <Eye className="h-3.5 w-3.5 opacity-40" />
                                Pending
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      <PlaceOrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
      />
    </div>
  );
}
