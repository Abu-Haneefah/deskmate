"use client";

import { useState } from "react";
import { Ban } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import {
  PremiumReceipt,
  type ReceiptData,
} from "@/components/receipts/PremiumReceipt";
import { formatNaira } from "@/lib/format";

const INITIAL_RECEIPTS: ReceiptData[] = [
  {
    receiptNumber: "DM-2026-0148",
    verificationToken: "dm-2026-0148",
    customerName: "Corona Schools, Victoria Island",
    customerLocation: "Victoria Island, Lagos",
    issuedDate: "29 Dec 2026 · 09:14 AM",
    paymentMethod: "Bank transfer",
    status: "Paid",
    subtotal: 412000,
    totalAmount: 412000,
    amountPaid: 412000,
    items: [
      { name: "Double A A4 Copy Paper", packSize: "Box (5 reams)", quantity: 6, unitPrice: 43000 },
      { name: "Bic Cristal Ballpoint Pens", packSize: "Pack of 50", quantity: 10, unitPrice: 4200 },
      { name: "Whiteboard Markers Set", packSize: "Pack of 12", quantity: 8, unitPrice: 6500 },
      { name: "Heavy-Duty Metal Stapler", packSize: "Unit + 1,000 staples", quantity: 5, unitPrice: 11800 },
    ],
  },
  {
    receiptNumber: "DM-2026-0147",
    verificationToken: "dm-2026-0147",
    customerName: "Greensprings School, Lekki",
    customerLocation: "Lekki Phase 1, Lagos",
    issuedDate: "28 Dec 2026 · 02:40 PM",
    paymentMethod: "Bank transfer",
    status: "Balance due",
    subtotal: 248000,
    totalAmount: 248000,
    amountPaid: 213000,
    items: [
      { name: "40-Leaf Exercise Books", packSize: "Pack of 12", quantity: 40, unitPrice: 3600 },
      { name: "Whiteboard Markers Set", packSize: "Pack of 12", quantity: 16, unitPrice: 6500 },
    ],
  },
  {
    receiptNumber: "DM-2026-0146",
    verificationToken: "dm-2026-0146",
    customerName: "Paystack Office Operations",
    customerLocation: "Ikeja GRA, Lagos",
    issuedDate: "27 Dec 2026 · 11:05 AM",
    paymentMethod: "POS terminal",
    status: "Paid",
    subtotal: 186400,
    totalAmount: 186400,
    amountPaid: 186400,
    items: [
      { name: "HP 85A Black LaserJet Toner", packSize: "Single cartridge", quantity: 2, unitPrice: 48500 },
      { name: "Double A A4 Copy Paper", packSize: "Ream (500 sheets)", quantity: 9, unitPrice: 9500 },
    ],
  },
];

export default function AdminReceiptsPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [receipts, setReceipts] = useState<ReceiptData[]>(INITIAL_RECEIPTS);
  const [selectedNumber, setSelectedNumber] = useState<string>(
    INITIAL_RECEIPTS[0].receiptNumber
  );

  const selected =
    receipts.find((r) => r.receiptNumber === selectedNumber) ?? receipts[0];

  const handleVoid = async (row: ReceiptData) => {
    const ok = await confirm({
      title: `Void receipt ${row.receiptNumber}?`,
      description:
        "Voiding restores all sold items back into inventory and permanently marks this receipt VOID in the audit log.",
      summary: [
        { label: "Customer", value: row.customerName },
        { label: "Amount", value: formatNaira(row.totalAmount) },
      ],
      confirmLabel: "Void receipt",
      variant: "danger",
      typeToConfirm: "VOID",
    });

    if (ok) {
      setReceipts((prev) =>
        prev.map((r) =>
          r.receiptNumber === row.receiptNumber ? { ...r, status: "VOID" } : r
        )
      );
      toast({
        title: `Receipt ${row.receiptNumber} voided`,
        description: "Inventory restored and logged in the audit trail.",
        variant: "error",
      });
    }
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
        description="QR-verified DM-YYYY receipts with PNG, PDF, JSON downloads, and instant WhatsApp sharing."
      />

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
              onClick={() => handleVoid(selected)}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-error/25 text-xs font-semibold text-error transition-colors hover:bg-error-container/50 cursor-pointer"
            >
              <Ban className="h-3.5 w-3.5" />
              Void receipt &amp; restore stock
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
