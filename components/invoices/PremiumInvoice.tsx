"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MessageCircle,
  Printer,
} from "lucide-react";
import Link from "next/link";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/shared/ToastProvider";
import { BRAND } from "@/config/brand";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";

export interface InvoiceLineItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceData {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerType: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerAddress?: string | null;
  issuedAt: string;
  dueDate?: string | null;
  items: InvoiceLineItem[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled";
  note?: string | null;
  receiptNumber?: string | null;
  receiptToken?: string | null;
}

function formatCustomerType(type: string) {
  const t = type.trim().toLowerCase();
  if (t === "office") return "Business";
  if (t === "school") return "School";
  if (t === "individual") return "Individual";
  return type
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase()) || "Customer";
}

export function PremiumInvoice({ invoice }: { invoice: InvoiceData }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#FAF6EE",
      });
      const a = document.createElement("a");
      a.download = `${invoice.invoiceNumber}.png`;
      a.href = dataUrl;
      a.click();
      toast({
        title: "Invoice downloaded",
        description: `${invoice.invoiceNumber}.png saved.`,
        variant: "copper",
      });
    } catch (err) {
      toast({
        title: "Download failed",
        description: err instanceof Error ? err.message : "Could not export PNG.",
        variant: "error",
      });
    } finally {
      setDownloading(false);
    }
  };

  const statusVariant =
    invoice.status === "paid"
      ? "success"
      : invoice.status === "cancelled" || invoice.status === "overdue"
        ? "error"
        : invoice.status === "draft"
          ? "neutral"
          : "copper";

  const whatsappSummary = `Hello ${invoice.customerName},\n\nPlease find your Deskmate Invoice *${invoice.invoiceNumber}* for *${formatNaira(invoice.totalAmount)}*.${
    invoice.dueDate
      ? `\nDue date: ${new Date(invoice.dueDate).toLocaleDateString("en-NG", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}`
      : ""
  }\n\nReply here on WhatsApp to confirm payment and receive your verified QR receipt.`;

  return (
    <div className="space-y-4">
      {/* Action bar */}
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <button
          type="button"
          onClick={() => void handleDownloadPng()}
          disabled={downloading}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-ink px-3.5 text-xs font-semibold text-white hover:bg-deep-ink disabled:opacity-60 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-light-copper" />
          {downloading ? "Saving…" : "Download PNG"}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-lowest px-3.5 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5 text-copper" />
          Print / PDF
        </button>
        <a
          href={buildWhatsAppMessageUrl(
            whatsappSummary,
            invoice.customerPhone ?? undefined
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-copper/35 bg-copper-tint/60 px-3.5 text-xs font-semibold text-on-copper-tint hover:bg-copper-tint"
        >
          <MessageCircle className="h-3.5 w-3.5 text-copper" />
          Send on WhatsApp
        </a>
        {invoice.status === "paid" && invoice.receiptToken && (
          <Link
            href={`/receipts/${invoice.receiptToken}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-success/35 bg-success-container px-3.5 text-xs font-semibold text-success hover:opacity-90"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            View receipt ({invoice.receiptNumber})
            <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>

      {/* Invoice Paper */}
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-2xl border border-outline-variant bg-ivory p-6 sm:p-8 shadow-[0_24px_60px_-28px_rgba(23,21,59,0.28)]"
      >
        {/* Top Navy Header */}
        <div className="relative z-10 flex flex-col gap-4 border-b border-outline-variant pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <DeskmateLogo size="md" />
            <p className="mt-2 text-xs text-slate">
              {BRAND.location} · WhatsApp: {BRAND.whatsappDisplay}
            </p>
            <p className="text-xs text-slate">{BRAND.email}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-copper">
              Invoice
            </p>
            <p className="mt-1 font-serif text-3xl font-semibold text-ink tabular-nums">
              {invoice.invoiceNumber}
            </p>
            <div className="mt-2 flex sm:justify-end">
              <Badge variant={statusVariant}>
                {invoice.status.toUpperCase()}
              </Badge>
            </div>
          </div>
        </div>

        {/* Luxury subtle background watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <div className="flex flex-col items-center opacity-[0.045] -rotate-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/Deskmate_Icon.svg"
              alt=""
              className="h-44 w-44 object-contain"
            />
            <span className="mt-1 font-serif text-4xl font-semibold tracking-[0.28em] text-ink uppercase">
              Deskmate
            </span>
          </div>
        </div>

        {/* Paid Stamp */}
        {invoice.status === "paid" && (
          <div className="pointer-events-none absolute right-8 top-36 z-20 -rotate-12 rounded-xl border-2 border-emerald-600/50 bg-emerald-50/70 px-4 py-1 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-700">
              Paid
            </p>
            {invoice.receiptNumber && (
              <p className="text-[10px] font-semibold text-emerald-800/80 tabular-nums">
                {invoice.receiptNumber}
              </p>
            )}
          </div>
        )}

        {/* Bill To + Dates */}
        <div className="relative z-10 grid gap-5 py-6 sm:grid-cols-2 border-b border-outline-variant/80">
          <div className="space-y-1 text-xs">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
              Billed to
            </p>
            <p className="font-serif text-2xl font-semibold text-ink leading-tight">
              {invoice.customerName}
            </p>
            <div className="pt-0.5">
              <Badge variant="ink">{formatCustomerType(invoice.customerType)}</Badge>
            </div>
            {invoice.customerPhone && (
              <p className="pt-1 text-graphite">{invoice.customerPhone}</p>
            )}
            {invoice.customerEmail && (
              <p className="text-slate">{invoice.customerEmail}</p>
            )}
            {invoice.customerAddress && (
              <p className="text-slate">{invoice.customerAddress}</p>
            )}
          </div>

          <div className="space-y-2 text-xs sm:text-right">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
                Issue date
              </p>
              <p className="mt-0.5 font-semibold text-ink">
                {new Date(invoice.issuedAt).toLocaleDateString("en-NG", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            {invoice.dueDate && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
                  Due date
                </p>
                <p className="mt-0.5 font-semibold text-copper">
                  {new Date(invoice.dueDate).toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Line Items */}
        <div className="relative z-10 overflow-x-auto py-5">
          <table className="w-full min-w-[420px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-outline-variant text-[10px] font-semibold uppercase tracking-[0.08em] text-slate">
                <th className="py-2 pr-4">Item / Description</th>
                <th className="py-2 px-3 text-right">Qty</th>
                <th className="py-2 px-3 text-right">Unit price</th>
                <th className="py-2 pl-3 text-right">Line total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {invoice.items.map((item, idx) => (
                <tr key={`${item.name}-${idx}`}>
                  <td className="py-3 pr-4 font-semibold text-ink">
                    {item.name}
                  </td>
                  <td className="py-3 px-3 text-right text-graphite tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-3 text-right text-graphite tabular-nums">
                    {formatNaira(item.unitPrice)}
                  </td>
                  <td className="py-3 pl-3 text-right font-semibold text-ink tabular-nums">
                    {formatNaira(item.quantity * item.unitPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="relative z-10 flex flex-col gap-5 border-t border-outline-variant pt-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xs space-y-1 text-[11px] text-slate">
            <p className="font-semibold text-graphite">Payment instructions</p>
            <p>
              Kindly confirm transfer via WhatsApp ({BRAND.whatsappDisplay})
              quoting <span className="font-semibold text-ink">{invoice.invoiceNumber}</span>.
              Upon confirmation, a verified QR receipt will be issued immediately.
            </p>
            {invoice.note && (
              <p className="pt-1 italic text-graphite/80">Note: {invoice.note}</p>
            )}
          </div>

          <div className="w-full sm:w-64 space-y-2 text-xs">
            <div className="flex items-center justify-between text-graphite">
              <span>Subtotal</span>
              <span className="font-medium tabular-nums">
                {formatNaira(invoice.subtotal)}
              </span>
            </div>
            {invoice.discountAmount > 0 && (
              <div className="flex items-center justify-between text-copper">
                <span>Discount</span>
                <span className="font-medium tabular-nums">
                  −{formatNaira(invoice.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-outline-variant pt-2.5">
              <span className="font-semibold text-ink">Total due</span>
              <span className="font-serif text-3xl font-semibold text-ink tabular-nums">
                {formatNaira(invoice.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
