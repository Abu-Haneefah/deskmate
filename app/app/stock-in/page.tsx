"use client";

import { useState } from "react";
import { PlusSquare } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/shared/ToastProvider";
import { useCustomerPortal } from "@/features/customer/CustomerPortalProvider";

export default function CustomerStockInPage() {
  const { toast } = useToast();
  const { items, locations, activity, stockIn } = useCustomerPortal();

  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [qty, setQty] = useState("5");
  const [cost, setCost] = useState("");
  const [location, setLocation] = useState(items[0]?.location ?? locations[0] ?? "Admin Office");
  const [note, setNote] = useState("");

  const activeItem = items.find((i) => i.id === itemId) ?? items[0] ?? null;
  const stockInLogs = activity.filter(
    (a) => a.kind === "stock_in" || a.kind === "receipt_sync"
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    const count = Math.max(1, Math.floor(Number(qty) || 1));
    const unitCost =
      cost.trim() === "" ? activeItem.lastCost : Math.max(0, Number(cost) || 0);

    stockIn({
      itemId: activeItem.id,
      quantity: count,
      unitCost,
      location,
      note,
    });
    toast({
      title: "Stock updated",
      description: `Added +${count} ${activeItem.unit} to ${activeItem.name}.`,
      variant: "copper",
    });
    setQty("5");
    setCost("");
    setNote("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Stock <span className="italic font-normal text-copper">in</span>
          </>
        }
        description="Log newly received supplies or restock deliveries from Deskmate and other vendors."
      />

      <div className="grid gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4 xl:col-span-5"
        >
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Receive supplies
          </h2>

          <div>
            <label className="block text-xs font-semibold text-graphite">Supply item</label>
            <Select
              value={activeItem?.id ?? ""}
              onChange={(val) => {
                setItemId(val);
                const found = items.find((i) => i.id === val);
                if (found) setLocation(found.location);
              }}
              className="mt-1"
              options={items.map((i) => ({ value: i.id, label: i.name }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-graphite">Quantity added</label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-graphite">Unit cost (₦)</label>
              <input
                type="number"
                min={0}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder={String(activeItem?.lastCost ?? 0)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-graphite">Store location</label>
            <Select
              value={location}
              onChange={setLocation}
              className="mt-1"
              options={locations.map((l) => ({ value: l, label: l }))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-graphite">Note / receipt #</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Receipt DM-2026-0155"
              className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
          >
            <PlusSquare className="h-4 w-4 text-light-copper" />
            Add to stock
          </button>
        </form>

        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Stock-in history
          </h2>
          <div className="mt-4 divide-y divide-outline-variant/60">
            {stockInLogs.map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 py-3.5 text-xs">
                <div>
                  <p className="font-semibold text-ink">{log.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate">{log.subtitle}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-semibold text-success tabular-nums">
                    +{log.quantityDelta}
                  </span>
                  <p className="text-[11px] text-slate">
                    {new Date(log.dateIso).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
