"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { toPng } from "html-to-image";
import {
  Copy,
  Download,
  ExternalLink,
  FileDown,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { useToast } from "@/components/shared/ToastProvider";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

export interface ReceiptLineItem {
  name: string;
  packSize: string;
  quantity: number;
  unitPrice: number;
}

export interface ReceiptData {
  receiptNumber: string;
  verificationToken: string;
  customerName: string;
  customerLocation?: string;
  issuedDate: string;
  paymentMethod?: string;
  status: "Paid" | "Balance due" | "VOID";
  amountPaid: number;
  subtotal: number;
  discount?: number;
  totalAmount: number;
  items: ReceiptLineItem[];
  footerNote?: string;
}

interface PremiumReceiptProps {
  receipt: ReceiptData;
  showActions?: boolean;
  compact?: boolean;
}

export function PremiumReceipt({
  receipt,
  showActions = true,
  compact = false,
}: PremiumReceiptProps) {
  const { toast } = useToast();
  const receiptRef = useRef<HTMLDivElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  const siteUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const verificationUrl = `${siteUrl}/receipts/${receipt.verificationToken}`;
  const balanceDue = Math.max(0, receipt.totalAmount - receipt.amountPaid);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verificationUrl, {
      width: 220,
      margin: 1,
      color: {
        dark: "#17153B",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Ignore QR generation errors
      });
    return () => {
      active = false;
    };
  }, [verificationUrl]);

  const handleDownloadPng = async () => {
    if (!receiptRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(receiptRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#FAF6EE",
      });
      const link = document.createElement("a");
      link.download = `${receipt.receiptNumber}.png`;
      link.href = dataUrl;
      link.click();
      toast({
        title: "Receipt downloaded (PNG)",
        description: `${receipt.receiptNumber}.png saved to your device.`,
        variant: "copper",
      });
    } catch {
      toast({
        title: "Could not export PNG",
        description: "Try Print / PDF instead.",
        variant: "error",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(receipt, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receipt.receiptNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: "Receipt data exported",
      description: `${receipt.receiptNumber}.json downloaded.`,
      variant: "info",
    });
  };

  const handleCopyLink = () => {
    void navigator.clipboard?.writeText(verificationUrl);
    toast({
      title: "Verification link copied",
      description: "Share it on WhatsApp or email.",
      variant: "success",
    });
  };

  const isVoid = receipt.status === "VOID";
  const isPaid = receipt.status === "Paid";

  return (
    <div className="space-y-4">
      {/* A4 Portrait Printable Receipt Sheet */}
      <div
        ref={receiptRef}
        className={cn(
          "relative mx-auto flex flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest shadow-[0_18px_46px_-24px_rgba(23,21,59,0.22)] print:max-w-none print:rounded-none print:border-0 print:shadow-none",
          compact
            ? "min-h-[620px] p-6 sm:p-9 text-xs"
            : "min-h-[820px] w-full max-w-[720px] p-8 sm:p-12 text-sm"
        )}
      >
        {/* Top subtle copper hairline accent */}
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-ink via-copper to-ink" />

        {/* Subtle Luxury Background Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center select-none overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/Deskmate_Icon.svg"
            alt=""
            className="h-64 w-64 opacity-[0.04] -rotate-6"
          />
          <span className="-mt-6 font-serif text-6xl font-semibold tracking-[0.28em] text-ink/[0.035] uppercase -rotate-6">
            Deskmate
          </span>
        </div>

        {/* VOID Watermark Stamp */}
        {isVoid && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <span className="-rotate-12 rounded-xl border-4 border-error/50 px-8 py-2 font-serif text-5xl font-bold tracking-[0.22em] text-error/45 uppercase">
              VOID
            </span>
          </div>
        )}

        {/* Header: Brand left, Receipt # right */}
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <DeskmateLogo size={compact ? "sm" : "md"} />
            <div className="space-y-0.5 text-xs text-slate">
              <p>
                {BRAND.legalName} · {BRAND.location}
              </p>
              <p>WhatsApp: {BRAND.whatsappDisplay}</p>
            </div>
          </div>

          <div className="text-left sm:text-right space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate">
              Receipt
            </p>
            <p className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-ink tabular-nums">
              {receipt.receiptNumber}
            </p>
            <p className="text-xs text-slate tabular-nums">{receipt.issuedDate}</p>
            <div className="pt-1">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-3 py-0.5 text-[11px] font-semibold",
                  isVoid
                    ? "border-error/40 bg-error-container text-error"
                    : isPaid
                      ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                      : "border-copper/35 bg-copper-tint text-on-copper-tint"
                )}
              >
                {isVoid ? "VOID" : isPaid ? "Paid in full" : "Balance due"}
              </span>
            </div>
          </div>
        </div>

        {/* Dashed Divider */}
        <div className="relative z-10 my-7 border-t border-dashed border-outline-variant" />

        {/* Customer & Payment Method */}
        <div className="relative z-10 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
              Customer
            </p>
            <p className="mt-1 text-base font-semibold text-ink">
              {receipt.customerName}
            </p>
            {receipt.customerLocation && (
              <p className="text-xs text-slate">{receipt.customerLocation}</p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
              Payment method
            </p>
            <p className="mt-1 text-base font-semibold text-ink">
              {receipt.paymentMethod ?? "Bank transfer"}
            </p>
          </div>
        </div>

        {/* Clean A4 Line-Items Table */}
        <div className="relative z-10 mt-8 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-outline-variant text-[10px] font-semibold uppercase tracking-[0.1em] text-slate">
                <th className="py-2.5 pr-4">Item</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit</th>
                <th className="py-2.5 pl-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {receipt.items.map((item, idx) => (
                <tr key={`${item.name}-${idx}`}>
                  <td className="py-4 pr-4">
                    <p className="font-semibold text-ink">{item.name}</p>
                    {item.packSize && (
                      <p className="mt-0.5 text-[11px] text-slate">
                        {item.packSize}
                      </p>
                    )}
                  </td>
                  <td className="py-4 px-3 text-center font-medium text-graphite tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-4 px-3 text-right text-slate tabular-nums">
                    {formatNaira(item.unitPrice)}
                  </td>
                  <td className="py-4 pl-3 text-right font-semibold text-ink tabular-nums">
                    {formatNaira(item.unitPrice * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Section */}
        <div className="relative z-10 mt-2 space-y-2.5 border-t border-dashed border-outline-variant pt-5 text-xs sm:text-sm">
          <div className="flex items-center justify-between text-slate">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatNaira(receipt.subtotal)}</span>
          </div>
          {Boolean(receipt.discount) && (
            <div className="flex items-center justify-between text-emerald-700">
              <span>Discount</span>
              <span className="tabular-nums">
                -{formatNaira(receipt.discount ?? 0)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-outline-variant/80 pt-3 text-lg sm:text-xl font-bold text-ink">
            <span>Total</span>
            <span className="font-serif text-2xl sm:text-3xl font-semibold tabular-nums">
              {formatNaira(receipt.totalAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs sm:text-sm text-copper">
            <span className="font-medium">Amount paid</span>
            <span className="font-semibold tabular-nums">
              {formatNaira(receipt.amountPaid)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="font-semibold text-ink">Balance</span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                balanceDue > 0 ? "text-copper" : "text-ink"
              )}
            >
              {balanceDue > 0
                ? formatNaira(balanceDue)
                : "₦0 (Paid in full)"}
            </span>
          </div>
        </div>

        {/* Footer anchored to bottom of A4 sheet: Thank-you left, QR right */}
        <div className="relative z-10 mt-auto pt-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between border-t border-outline-variant/60">
          <div className="max-w-sm space-y-1.5">
            <p className="font-serif text-xl font-medium italic text-copper">
              Thank you for choosing Deskmate.
            </p>
            <p className="text-xs font-semibold text-ink">
              {receipt.footerNote ?? "Goods received in good condition."}
            </p>
            <p className="text-[11px] leading-relaxed text-slate">
              Items in original, unopened condition may be exchanged within 7 days
              with this verified receipt.
            </p>
            <p className="inline-flex items-center gap-1 pt-1 text-[10px] font-mono text-slate">
              <ShieldCheck className="h-3.5 w-3.5 text-copper" />
              Verify ID: {receipt.verificationToken.slice(0, 18)}…
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-center gap-1.5">
            <div className="h-28 w-28 overflow-hidden rounded-2xl border border-outline-variant bg-white p-2 shadow-sm">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt={`QR verification code for ${receipt.receiptNumber}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] text-slate">
                  QR…
                </div>
              )}
            </div>
            <span className="text-[10px] font-medium text-slate">
              Scan to verify receipt
            </span>
          </div>
        </div>
      </div>

      {/* Multi-Format Download & Share Actions */}
      {showActions && (
        <div className="print:hidden space-y-2.5 mx-auto w-full max-w-[720px]">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownloadPng}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-ink px-3 text-xs font-semibold text-white transition-colors hover:bg-deep-ink disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-light-copper" />
              {exporting ? "Saving…" : "Download PNG"}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-xs font-semibold text-ink transition-colors hover:bg-surface-low cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5 text-copper" />
              Print / PDF
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-xs font-semibold text-ink transition-colors hover:bg-surface-low sm:col-span-1 cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5 text-slate" />
              Export JSON
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-ink hover:bg-sand cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-copper" />
              Copy link
            </button>

            <a
              href={`/receipts/${receipt.verificationToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-ink hover:bg-sand"
            >
              <ExternalLink className="h-3.5 w-3.5 text-copper" />
              Verify page
            </a>

            <a
              href={buildWhatsAppMessageUrl(
                `Hello ${receipt.customerName}, here is your verified Deskmate receipt ${receipt.receiptNumber} (${formatNaira(
                  receipt.totalAmount
                )}): ${verificationUrl}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-copper/35 bg-copper-tint/70 px-3 text-xs font-semibold text-on-copper-tint hover:bg-copper-tint sm:col-span-1"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
