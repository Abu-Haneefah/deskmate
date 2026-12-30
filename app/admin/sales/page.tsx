"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Plus, ReceiptText, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Select } from "@/components/ui/Select";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { CATALOG_PRODUCTS } from "@/lib/catalog";
import { formatNaira, formatReceiptNumber } from "@/lib/format";

interface SaleLine {
  id: string;
  productLabel: string;
  unitPrice: number;
  quantity: number;
}

const CUSTOMERS = [
  "Walk-in Customer (Ikeja)",
  "Corona Schools, Victoria Island",
  "Greensprings School, Lekki",
  "Paystack Office Operations",
];

export default function AdminSalesPage() {
  const { confirm } = useConfirm();
  const [customer, setCustomer] = useState(CUSTOMERS[1]);
  const [lines, setLines] = useState<SaleLine[]>([
    {
      id: "l1",
      productLabel: "Double A A4 Copy Paper · Ream (500 sheets)",
      unitPrice: 9500,
      quantity: 5,
    },
  ]);
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState<number>(47500);
  const [method, setMethod] = useState("bank_transfer");
  const [syncToCustomer, setSyncToCustomer] = useState(true);
  const [selectedOptionKey, setSelectedOptionKey] = useState("");
  const [lastReceipt, setLastReceipt] = useState<string | null>(null);
  const [sequence, setSequence] = useState(149);

  const flatOptions = useMemo(
    () =>
      CATALOG_PRODUCTS.flatMap((p) =>
        p.options.map((o) => ({
          key: o.id,
          label: `${p.name} · ${o.label}`,
          price: o.price,
        }))
      ),
    []
  );

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const total = Math.max(0, subtotal - discount);
  const balance = Math.max(0, total - amountPaid);

  const handleAddLine = () => {
    const match = flatOptions.find((o) => o.key === selectedOptionKey) ?? flatOptions[0];
    if (!match) return;
    setLines((prev) => [
      ...prev,
      {
        id: `l-${Date.now()}`,
        productLabel: match.label,
        unitPrice: match.price,
        quantity: 1,
      },
    ]);
  };

  const handleRecordSale = async () => {
    const receiptNo = formatReceiptNumber(2026, sequence);
    const ok = await confirm({
      title: `Record sale ${receiptNo}?`,
      description:
        "In one atomic database transaction, Deskmate will deduct stock, generate the branded receipt, and optionally sync items to the customer's inventory.",
      summary: [
        { label: "Customer", value: customer },
        { label: "Total amount", value: formatNaira(total) },
        { label: "Amount paid", value: formatNaira(amountPaid) },
        { label: "Balance due", value: formatNaira(balance) },
        {
          label: "Sync to customer inventory",
          value: syncToCustomer ? "Yes" : "No",
        },
      ],
      confirmLabel: "Confirm & issue receipt",
    });

    if (ok) {
      setLastReceipt(receiptNo);
      setSequence((s) => s + 1);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Record{" "}
            <span className="italic font-normal text-copper">sale</span>
          </>
        }
        description="Log WhatsApp-confirmed orders, deduct stock, issue DM-YYYY receipts, and sync to customer inventory."
      />

      {lastReceipt && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-success/25 bg-success-container px-4 py-3 text-xs font-semibold text-on-success-container">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Sale recorded and receipt {lastReceipt} issued cleanly.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Customer &amp; items
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Customer / organization
                </label>
                <Select
                  value={customer}
                  onChange={setCustomer}
                  className="mt-1.5"
                  options={CUSTOMERS.map((c) => ({ value: c, label: c }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Payment method
                </label>
                <Select
                  value={method}
                  onChange={setMethod}
                  className="mt-1.5"
                  options={[
                    { value: "bank_transfer", label: "Bank transfer" },
                    { value: "cash", label: "Cash" },
                    { value: "pos", label: "POS terminal" },
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Select
                value={selectedOptionKey || flatOptions[0]?.key || ""}
                onChange={setSelectedOptionKey}
                placeholder="Select product pack..."
                className="flex-1 min-w-[220px]"
                options={flatOptions.map((opt) => ({
                  value: opt.key,
                  label: opt.label,
                  hint: formatNaira(opt.price),
                }))}
              />
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-ink hover:bg-sand cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-copper" />
                Add item
              </button>
            </div>

            <div className="divide-y divide-outline-variant/60 rounded-xl border border-outline-variant/80">
              {lines.map((line) => (
                <div
                  key={line.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <span className="font-semibold text-ink flex-1 min-w-[180px]">
                    {line.productLabel}
                  </span>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l) =>
                            l.id === line.id
                              ? { ...l, quantity: Math.max(1, Number(e.target.value) || 1) }
                              : l
                          )
                        )
                      }
                      className="h-8 w-16 rounded-[8px] border border-outline-variant px-2 text-center font-semibold tabular-nums"
                    />
                    <span className="w-24 text-right font-semibold text-ink tabular-nums">
                      {formatNaira(line.unitPrice * line.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLines((prev) => prev.filter((l) => l.id !== line.id))
                      }
                      aria-label="Remove item"
                      className="rounded-md p-1 text-slate hover:text-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-outline-variant bg-deep-ink p-6 text-ivory space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-light-copper">
                Summary
              </p>
              <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] tabular-nums text-ivory/75">
                {formatReceiptNumber(2026, sequence)}
              </span>
            </div>

            <div className="space-y-2.5 border-y border-white/10 py-4 text-xs">
              <div className="flex justify-between">
                <span className="text-ivory/65">Subtotal</span>
                <span className="font-semibold tabular-nums">{formatNaira(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ivory/65">Discount (₦)</span>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                  className="h-7 w-24 rounded-md border border-white/15 bg-white/5 px-2 text-right text-xs text-ivory tabular-nums outline-none"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ivory/65">Amount paid (₦)</span>
                <input
                  type="number"
                  min={0}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(Math.max(0, Number(e.target.value) || 0))}
                  className="h-7 w-24 rounded-md border border-white/15 bg-white/5 px-2 text-right text-xs text-ivory tabular-nums outline-none"
                />
              </div>
              <div className="flex justify-between pt-2 text-sm font-semibold">
                <span>Total</span>
                <span className="text-light-copper tabular-nums">{formatNaira(total)}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-ivory/55">Balance due</span>
                <span className="tabular-nums">{formatNaira(balance)}</span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-ivory/80 cursor-pointer">
              <input
                type="checkbox"
                checked={syncToCustomer}
                onChange={(e) => setSyncToCustomer(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-copper"
              />
              <span>Add purchased items to customer&apos;s inventory automatically</span>
            </label>

            <button
              type="button"
              disabled={lines.length === 0}
              onClick={handleRecordSale}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-copper text-xs font-semibold text-white transition-colors hover:bg-secondary disabled:opacity-50 cursor-pointer"
            >
              <ReceiptText className="h-4 w-4" />
              Issue receipt &amp; deduct stock
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
