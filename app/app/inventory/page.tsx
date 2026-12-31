"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Boxes, Plus, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import {
  estimateDaysLeft,
  formatStockBalance,
  getTotalPieces,
  useCustomerPortal,
} from "@/features/customer/CustomerPortalProvider";
import { formatNaira } from "@/lib/format";
import { MOTION } from "@/config/motion";

export default function CustomerInventoryPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const {
    items,
    locations,
    searchQuery,
    selectedLocation,
    addItem,
    updateItem,
    deleteItem,
  } = useCustomerPortal();

  const [statusFilter, setStatusFilter] = useState<"all" | "low" | "healthy">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Writing");
  const [newLocation, setNewLocation] = useState(locations[0] ?? "Admin Office");
  const [customLocation, setCustomLocation] = useState("");
  const [newUnit, setNewUnit] = useState("packs");
  const [newQty, setNewQty] = useState("10");
  const [newReorder, setNewReorder] = useState("4");
  const [newCost, setNewCost] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedLocation !== "all" && item.location !== selectedLocation) return false;
      const isLow = item.quantity <= item.reorderLevel;
      if (statusFilter === "low" && !isLow) return false;
      if (statusFilter === "healthy" && isLow) return false;
      if (!q) return true;
      return `${item.name} ${item.location} ${item.category}`.toLowerCase().includes(q);
    });
  }, [items, searchQuery, selectedLocation, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedLocation =
      newLocation === "__custom__" ? customLocation.trim() : newLocation;
    if (!newName.trim() || !resolvedLocation) return;

    addItem({
      name: newName.trim(),
      category: newCategory,
      location: resolvedLocation,
      unit: newUnit.trim() || "units",
      quantity: Math.max(0, Number(newQty) || 0),
      reorderLevel: Math.max(0, Number(newReorder) || 0),
      dailyUsageRate: 0.3,
      lastCost: Math.max(0, Number(newCost) || 0),
    });

    toast({
      title: "Item added",
      description: `${newName.trim()} is now tracked in ${resolvedLocation}.`,
      variant: "copper",
    });

    setNewName("");
    setCustomLocation("");
    setNewCost("");
    setShowAdd(false);
  };

  const handleDelete = async (id: string, name: string) => {
    const ok = await confirm({
      title: `Remove "${name}"?`,
      description: "This stops tracking the item in your inventory ledger.",
      confirmLabel: "Remove item",
      variant: "danger",
    });
    if (!ok) return;
    deleteItem(id);
    toast({ title: "Item removed", description: name, variant: "info" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            My <span className="italic font-normal text-copper">inventory</span>
          </>
        }
        description="Edit quantities, adjust reorder levels, organize items by location, or add new supplies to track."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
          >
            <Plus className="h-4 w-4 text-light-copper" />
            Add supply item
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `All (${items.length})` },
            {
              key: "low",
              label: `Low stock (${items.filter((i) => i.quantity <= i.reorderLevel).length})`,
            },
            {
              key: "healthy",
              label: `Healthy (${items.filter((i) => i.quantity > i.reorderLevel).length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === tab.key
                ? "bg-ink text-white"
                : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Boxes className="h-5 w-5" />}
          title="No matching supplies"
          description="Try clearing your search filter or add a new supply item to start tracking."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
            >
              <Plus className="h-4 w-4 text-light-copper" />
              Add supply item
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                  <th className="px-5 py-3">Item</th>
                  <th className="px-3 py-3">Location</th>
                  <th className="px-3 py-3 text-right">In stock</th>
                  <th className="px-3 py-3 text-right">Pcs / pack</th>
                  <th className="px-3 py-3 text-right">Reorder at</th>
                  <th className="px-3 py-3 text-right">Est. days left</th>
                  <th className="px-3 py-3 text-right">Last cost</th>
                  <th className="px-3 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {filtered.map((item) => {
                  const isLow = item.quantity <= item.reorderLevel;
                  return (
                    <tr key={item.id} className="hover:bg-surface-low/40">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-ink">{item.name}</p>
                        <p className="text-[11px] text-slate">{item.category}</p>
                      </td>
                      <td className="px-3 py-3 text-slate">{item.location}</td>
                      <td className="px-3 py-3 text-right">
                        <div className="flex flex-col items-end">
                          <input
                            type="number"
                            min={0}
                            value={item.quantity}
                            onChange={(e) =>
                              updateItem(item.id, {
                                quantity: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-8 w-16 rounded-[6px] border border-transparent bg-transparent px-2 text-right font-semibold text-ink tabular-nums outline-none focus:border-copper focus:bg-white"
                          />
                          {(item.piecesPerPack ?? 1) > 1 && (
                            <span className="text-[10px] text-slate tabular-nums">
                              {formatStockBalance(item)} ({getTotalPieces(item)} pcs)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <input
                          type="number"
                          min={1}
                          value={item.piecesPerPack ?? 1}
                          onChange={(e) =>
                            updateItem(item.id, {
                              piecesPerPack: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                            })
                          }
                          title="Pieces inside one pack (e.g. 15, 24, 50, 90)"
                          className="h-8 w-16 rounded-[6px] border border-transparent bg-transparent px-2 text-right font-medium text-copper tabular-nums outline-none focus:border-copper focus:bg-white"
                        />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <input
                          type="number"
                          min={0}
                          value={item.reorderLevel}
                          onChange={(e) =>
                            updateItem(item.id, {
                              reorderLevel: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="h-8 w-16 rounded-[6px] border border-transparent bg-transparent px-2 text-right text-slate tabular-nums outline-none focus:border-copper focus:bg-white"
                        />
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-graphite tabular-nums">
                        {estimateDaysLeft(item)} days
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-ink tabular-nums">
                        {formatNaira(item.lastCost)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <Badge
                          variant={
                            getTotalPieces(item) === 0
                              ? "error"
                              : isLow
                                ? "copper"
                                : "success"
                          }
                        >
                          {getTotalPieces(item) === 0
                            ? "Out of stock"
                            : isLow
                              ? "Low"
                              : "Healthy"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id, item.name)}
                          aria-label={`Delete ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate hover:bg-error-container hover:text-error cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Supply Modal */}
      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAdd(false)}
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleCreate}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  Add <span className="italic font-normal text-copper">supply</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Item name
                  </label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Sticky Notes (Pack of 12)"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-graphite">
                      Category
                    </label>
                    <Select
                      value={newCategory}
                      onChange={setNewCategory}
                      className="mt-1"
                      options={[
                        { value: "Writing", label: "Writing" },
                        { value: "Paper & books", label: "Paper & books" },
                        { value: "Printing", label: "Printing" },
                        { value: "Desk & office", label: "Desk & office" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-graphite">
                      Unit label
                    </label>
                    <input
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                      placeholder="packs, reams, units"
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Location
                  </label>
                  <Select
                    value={newLocation}
                    onChange={setNewLocation}
                    className="mt-1"
                    options={[
                      ...locations.map((l) => ({ value: l, label: l })),
                      { value: "__custom__", label: "Custom location…" },
                    ]}
                  />
                  {newLocation === "__custom__" && (
                    <input
                      required
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      placeholder="e.g. Science Lab, Reception"
                      className="mt-2 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-graphite">
                      Qty
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newQty}
                      onChange={(e) => setNewQty(e.target.value)}
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-graphite">
                      Reorder at
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newReorder}
                      onChange={(e) => setNewReorder(e.target.value)}
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-graphite">
                      Cost (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newCost}
                      onChange={(e) => setNewCost(e.target.value)}
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
                >
                  Add item
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
