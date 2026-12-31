"use client";

import { useState } from "react";
import { MinusCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Select } from "@/components/ui/Select";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import {
  formatStockBalance,
  getTotalPieces,
  useCustomerPortal,
} from "@/features/customer/CustomerPortalProvider";
import { cn } from "@/lib/utils";

export default function CustomerUsagePage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { items, locations, addLocation, activity, profile, logUsage } =
    useCustomerPortal();

  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  const [mode, setMode] = useState<"packs" | "pieces">("packs");
  const [location, setLocation] = useState(
    items[0]?.location ?? locations[0] ?? "__custom__"
  );
  const [customLocation, setCustomLocation] = useState("");
  const [usedBy, setUsedBy] = useState(profile.fullName);
  const [note, setNote] = useState("");

  const activeItem = items.find((i) => i.id === itemId) ?? items[0] ?? null;
  const ppp = Math.max(1, Math.floor(activeItem?.piecesPerPack ?? 1));
  const isPackItem = ppp > 1;
  const effectiveMode: "packs" | "pieces" = isPackItem ? mode : "packs";
  const totalPiecesAvailable = activeItem ? getTotalPieces(activeItem) : 0;
  const maxDeductible = activeItem
    ? effectiveMode === "pieces"
      ? totalPiecesAvailable
      : activeItem.quantity
    : 0;

  const usageLogs = activity.filter((a) => a.kind === "usage");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    const resolvedLocation =
      location === "__custom__" ? customLocation.trim() : location;

    if (!resolvedLocation) {
      toast({
        title: "Location required",
        description: "Select a location or enter a custom location name.",
        variant: "error",
      });
      return;
    }

    const requested = Math.max(1, Math.floor(Number(qty) || 1));
    if (maxDeductible <= 0) {
      toast({
        title: "Out of stock",
        description: `${activeItem.name} has 0 ${
          effectiveMode === "pieces" ? "pieces" : activeItem.unit
        } remaining.`,
        variant: "error",
      });
      return;
    }

    const deducted = Math.min(requested, maxDeductible);
    const unitLabel = effectiveMode === "pieces" ? "pcs" : activeItem.unit;

    let remainingPreview = "";
    if (effectiveMode === "pieces") {
      const left = Math.max(0, totalPiecesAvailable - deducted);
      const packsLeft = Math.floor(left / ppp);
      const looseLeft = left % ppp;
      remainingPreview =
        looseLeft > 0
          ? `${packsLeft} ${activeItem.unit} + ${looseLeft} pcs (${left} pcs total)`
          : `${packsLeft} ${activeItem.unit} (${left} pcs total)`;
    } else {
      const packsLeft = Math.max(0, activeItem.quantity - deducted);
      const looseLeft = Math.max(0, Math.floor(activeItem.loosePieces ?? 0));
      remainingPreview =
        isPackItem && looseLeft > 0
          ? `${packsLeft} ${activeItem.unit} + ${looseLeft} pcs`
          : `${packsLeft} ${activeItem.unit}`;
    }

    const ok = await confirm({
      title: `Confirm usage of ${deducted} ${unitLabel}?`,
      description: `This will deduct ${deducted} ${unitLabel} of ${activeItem.name} for ${resolvedLocation}.`,
      summary: [
        { label: "Item", value: activeItem.name },
        { label: "Deducting", value: `${deducted} ${unitLabel}` },
        { label: "Location", value: resolvedLocation },
        { label: "Remaining after log", value: remainingPreview },
      ],
      confirmLabel: "Confirm & log usage",
      variant: "copper",
    });

    if (!ok) return;

    if (location === "__custom__" && customLocation.trim()) {
      addLocation(resolvedLocation);
      setLocation(resolvedLocation);
      setCustomLocation("");
    }

    logUsage({
      itemId: activeItem.id,
      quantity: deducted,
      location: resolvedLocation,
      mode: effectiveMode,
      usedBy: usedBy.trim() || profile.fullName,
      note,
    });

    toast({
      title: "Usage recorded",
      description: `Deducted ${deducted} ${unitLabel} of ${activeItem.name}.`,
      variant: "copper",
    });
    setQty("1");
    setNote("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Log <span className="italic font-normal text-copper">usage</span>
          </>
        }
        description="Record whole packs or individual pieces issued to classrooms, offices, or custom locations."
      />

      <div className="grid gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4 xl:col-span-5"
        >
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Issue supplies
          </h2>

          <div>
            <label className="block text-xs font-semibold text-graphite">
              Supply item
            </label>
            <Select
              value={activeItem?.id ?? ""}
              onChange={(val) => {
                setItemId(val);
                const found = items.find((i) => i.id === val);
                if (found) {
                  setLocation(found.location);
                  setMode((found.piecesPerPack ?? 1) > 1 ? "pieces" : "packs");
                }
              }}
              placeholder={
                items.length === 0
                  ? "No items in inventory yet"
                  : "Select a supply item…"
              }
              className="mt-1"
              options={items.map((i) => ({
                value: i.id,
                label: `${i.name} (${formatStockBalance(i)} left${
                  (i.piecesPerPack ?? 1) > 1
                    ? ` · ${i.piecesPerPack} pcs/pack`
                    : ""
                })`,
              }))}
            />
          </div>

          {isPackItem && activeItem && (
            <div className="space-y-2 rounded-xl border border-copper/25 bg-copper-tint/40 p-3">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-ink">
                  Pack size: {ppp} pcs per {activeItem.unit}
                </span>
                <span className="text-on-copper-tint font-semibold tabular-nums">
                  {totalPiecesAvailable} pcs total
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode("pieces")}
                  className={cn(
                    "h-8 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer",
                    effectiveMode === "pieces"
                      ? "bg-ink text-white"
                      : "border border-outline-variant bg-white text-graphite hover:text-ink"
                  )}
                >
                  Individual pieces
                </button>
                <button
                  type="button"
                  onClick={() => setMode("packs")}
                  className={cn(
                    "h-8 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer",
                    effectiveMode === "packs"
                      ? "bg-ink text-white"
                      : "border border-outline-variant bg-white text-graphite hover:text-ink"
                  )}
                >
                  Whole {activeItem.unit}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-graphite">
                Quantity ({effectiveMode === "pieces" ? "pieces" : activeItem?.unit ?? "units"})
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(1, maxDeductible)}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-graphite">
                Location
              </label>
              <Select
                value={location}
                onChange={setLocation}
                className="mt-1"
                options={[
                  ...locations.map((l) => ({ value: l, label: l })),
                  { value: "__custom__", label: "+ Custom location…" },
                ]}
              />
            </div>
          </div>

          {location === "__custom__" && (
            <div>
              <label className="block text-xs font-semibold text-graphite">
                New custom location
              </label>
              <input
                required
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                placeholder="e.g. Science Lab, JSS 2, Reception"
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-graphite">
              Issued / logged by
            </label>
            <input
              value={usedBy}
              onChange={(e) => setUsedBy(e.target.value)}
              className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-graphite">
              Note (optional)
            </label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Exam week printing"
              className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
            />
          </div>

          <button
            type="submit"
            disabled={!activeItem || maxDeductible <= 0}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-xs font-semibold text-white hover:bg-deep-ink disabled:opacity-50 cursor-pointer"
          >
            <MinusCircle className="h-4 w-4 text-light-copper" />
            Record usage
          </button>
        </form>

        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Usage history
          </h2>
          <div className="mt-4 divide-y divide-outline-variant/60">
            {usageLogs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate">
                No usage entries logged yet.
              </p>
            ) : (
              usageLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-3 py-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">{log.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate">
                      {log.subtitle}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-semibold text-copper tabular-nums">
                      {log.quantityDelta}
                    </span>
                    <p className="text-[11px] text-slate">
                      {new Date(log.dateIso).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
