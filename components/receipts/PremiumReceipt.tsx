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
      width: 180,
      margin: 1,
      color: {
        dark: "#17153B",
        light: "#FAF6EE",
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
        backgroundColor: "#FFFFFF",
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
      {/* Printable Receipt Card */}
      <div
        ref={receiptRef}
        className={cn(
          "relative overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest shadow-[0_18px_46px_-24px_rgba(23,21,59,0.22)]",
          compact ? "text-xs" : "text-sm"
        )}
      >
        {/* VOID Watermark Stamp */}
        {isVoid && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <span className="-rotate-12 rounded-xl border-4 border-error/50 px-8 py-2 font-serif text-5xl font-bold tracking-[0.22em] text-error/45 uppercase">
              VOID
            </span>
          </div>
        )}

        {/* Deep Ink Editorial Header */}
        <div className="bg-deep-ink px-6 py-6 text-ivory sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <DeskmateLogo variant="light" size={compact ? "sm" : "md"} />
              <p className="text-[11px] text-ivory/65">
                {BRAND.legalName} · {BRAND.location} · {BRAND.whatsappDisplay}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-light-copper">
                Official Supply Receipt
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold tracking-tight text-ivory tabular-nums">
                {receipt.receiptNumber}
              </p>
              <span
                className={cn(
                  "mt-1.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]",
                  isVoid
                    ? "border-error/50 bg-error/20 text-error-container"
                    : isPaid
                    ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                    : "border-light-copper/45 bg-copper/20 text-light-copper"
                )}
              >
                {receipt.status}
              </span>
            </div>
          </div>
        </div>

        {/* Copper Accent Hairline */}
        <div className="h-[2px] w-full bg-gradient-to-r from-copper via-light-copper to-copper" />

        {/* Receipt Metadata */}
        <div className="relative space-y-6 px-6 py-6 sm:px-8 overflow-hidden">
          {/* Subtle Luxury Background Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center select-none overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/Deskmate_Icon.svg"
              alt=""
              className="h-56 w-56 opacity-[0.045] -rotate-6"
            />
            <span className="-mt-6 font-serif text-5xl font-semibold tracking-[0.28em] text-ink/[0.04] uppercase -rotate-6 sm:text-6xl">
              Deskmate
            </span>
          </div>

          <div className="relative z-10 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
                Billed to
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {receipt.customerName}
              </p>
              {receipt.customerLocation && (
                <p className="text-xs text-slate">{receipt.customerLocation}</p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
                Issued &amp; payment
              </p>
              <p className="mt-1 text-xs font-semibold text-ink tabular-nums">
                {receipt.issuedDate}
              </p>
              <p className="text-xs text-slate">
                {receipt.paymentMethod ?? "Bank transfer"}
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div className="relative z-10 overflow-x-auto rounded-xl border border-outline-variant/80 bg-surface-lowest/75">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant/80 bg-surface-low/80 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate">
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-3 py-2.5 text-center">Qty</th>
                  <th className="px-3 py-2.5 text-right">Unit</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {receipt.items.map((item, idx) => (
                  <tr key={`${item.name}-${idx}`}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="text-[11px] text-slate">{item.packSize}</p>
                    </td>
                    <td className="px-3 py-3 text-center font-medium text-graphite tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-3 text-right text-slate tabular-nums">
                      {formatNaira(item.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                      {formatNaira(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals + Verification QR Block */}
          <div className="relative z-10 grid items-center gap-6 border-t border-outline-variant/70 pt-5 sm:grid-cols-12">
            {/* QR Code Verification */}
            <div className="flex items-center gap-3.5 rounded-xl border border-outline-variant/80 bg-ivory/80 p-3 sm:col-span-6">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-ivory p-1">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt={`QR verification code for ${receipt.receiptNumber}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[9px] text-slate">
                    QR…
                  </div>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink">
                  <ShieldCheck className="h-3.5 w-3.5 text-copper" />
                  Verified receipt
                </p>
                <p className="text-[10px] leading-snug text-slate">
                  Scan QR code to verify authenticity directly on Deskmate.
                </p>
                <p className="truncate font-mono text-[9px] text-copper">
                  ID: {receipt.verificationToken.slice(0, 13)}…
                </p>
              </div>
            </div>

            {/* Totals */}
            <div className="space-y-1.5 text-xs sm:col-span-6">
              <div className="flex justify-between text-slate">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatNaira(receipt.subtotal)}</span>
              </div>
              {Boolean(receipt.discount) && (
                <div className="flex justify-between text-success">
                  <span>Discount</span>
                  <span className="tabular-nums">
                    -{formatNaira(receipt.discount ?? 0)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-outline-variant/70 pt-2 text-base font-semibold text-ink">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatNaira(receipt.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate">
                <span>Amount paid</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatNaira(receipt.amountPaid)}
                </span>
              </div>
              {balanceDue > 0 && (
                <div className="flex justify-between text-[11px] font-semibold text-copper">
                  <span>Balance due</span>
                  <span className="tabular-nums">{formatNaira(balanceDue)}</span>
                </div>
              )}
            </div>
          </div>

          <p className="border-t border-outline-variant/60 pt-4 text-center text-[11px] text-slate">
            {receipt.footerNote ??
              "Thank you for choosing Deskmate. Goods received in good condition."}
          </p>
        </div>
      </div>

      {/* Multi-Format Download & Share Actions */}
      {showActions && (
        <div className="print:hidden space-y-2.5">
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
