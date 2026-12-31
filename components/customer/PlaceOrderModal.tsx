"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Plus, Send, Trash2, X } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/shared/ToastProvider";
import { useCustomerPortal } from "@/features/customer/CustomerPortalProvider";
import { CATALOG_PRODUCTS } from "@/lib/catalog";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import { MOTION } from "@/config/motion";

interface OrderLine {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
}

interface PlaceOrderModalProps {
  open: boolean;
  onClose: () => void;
}

export function PlaceOrderModal({ open, onClose }: PlaceOrderModalProps) {
  const { toast } = useToast();
  const { profile, items, locations, addLocation, recordPlacedOrder } =
    useCustomerPortal();

  const [lines, setLines] = useState<OrderLine[]>([
    { id: "l-1", name: "", unit: "pack", quantity: 1, unitPrice: 0 },
  ]);
  const [selectedLoc, setSelectedLoc] = useState<string>(
    locations[0] ?? "__custom__"
  );
  const [customLoc, setCustomLoc] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const catalogChoices = [
    ...items.map((i) => ({
      value: `inv:${i.id}`,
      label: `${i.name} (In inventory · ${formatNaira(i.lastCost)})`,
      name: i.name,
      unit: i.unit,
      price: i.lastCost,
    })),
    ...CATALOG_PRODUCTS.flatMap((p) =>
      p.options.map((o) => ({
        value: `cat:${p.id}:${o.id}`,
        label: `${p.name} — ${o.label} (${formatNaira(o.price)})`,
        name: `${p.name} (${o.label})`,
        unit: o.label,
        price: o.price,
      }))
    ),
  ];

  const handlePickPreset = (lineId: string, presetValue: string) => {
    if (presetValue === "__manual__") {
      setLines((prev) =>
        prev.map((l) =>
          l.id === lineId ? { ...l, name: "", unit: "unit", unitPrice: 0 } : l
        )
      );
      return;
    }
    const found = catalogChoices.find((c) => c.value === presetValue);
    if (!found) return;
    setLines((prev) =>
      prev.map((l) =>
        l.id === lineId
          ? { ...l, name: found.name, unit: found.unit, unitPrice: found.price }
          : l
      )
    );
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `l-${prev.length + 1}-${Math.random().toString(36).slice(2, 5)}`,
        name: "",
        unit: "pack",
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const removeLine = (id: string) => {
    setLines((prev) => (prev.length === 1 ? prev : prev.filter((l) => l.id !== id)));
  };

  const validLines = lines.filter((l) => l.name.trim().length > 0 && l.quantity > 0);
  const totalAmount = validLines.reduce(
    (sum, l) => sum + l.quantity * l.unitPrice,
    0
  );

  const resolvedLocation =
    selectedLoc === "__custom__" ? customLoc.trim() : selectedLoc;

  const whatsappUrl = buildWhatsAppOrderUrl({
    organization: `${profile.organizationName}${resolvedLocation ? ` (${resolvedLocation})` : ""}`,
    items: validLines.map((l) => ({
      name: l.name,
      packSize: l.unit,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
    })),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validLines.length === 0) {
      toast({
        title: "Add at least one item",
        description: "Select a product or enter a custom item name.",
        variant: "error",
      });
      return;
    }

    if (selectedLoc === "__custom__" && customLoc.trim()) {
      addLocation(customLoc.trim());
    }

    const fullNote = [
      resolvedLocation ? `Location: ${resolvedLocation}` : "",
      note.trim(),
    ]
      .filter(Boolean)
      .join(" · ");

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/place", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          organizationName: profile.organizationName,
          accountType: profile.accountType,
          phone: profile.phone,
          deliveryLocation: resolvedLocation,
          note: note.trim(),
          items: validLines.map((l) => ({
            name: l.name,
            quantity: l.quantity,
            unit: l.unit,
            unitPrice: l.unitPrice,
          })),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        orderRef?: string;
        totalAmount?: number;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        toast({
          title: "Order notification failed",
          description: data.error || "Please try again or send via WhatsApp.",
          variant: "error",
        });
        return;
      }

      const ref = data.orderRef || `ORD-${new Date().getFullYear()}`;
      recordPlacedOrder({
        orderRef: ref,
        itemsCount: validLines.reduce((sum, l) => sum + l.quantity, 0),
        totalAmount: data.totalAmount ?? totalAmount,
        note: fullNote,
      });

      toast({
        title: "Order placed!",
        description: `Order ${ref} sent to Deskmate admin.`,
        variant: "copper",
      });

      setLines([{ id: "l-1", name: "", unit: "pack", quantity: 1, unitPrice: 0 }]);
      setCustomLoc("");
      setNote("");
      onClose();
    } catch (err) {
      toast({
        title: "Order failed",
        description: err instanceof Error ? err.message : "Network error.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
          />
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{
              duration: MOTION.duration.surface,
              ease: MOTION.ease.paper,
            }}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  Place <span className="italic font-normal text-copper">new order</span>
                </h2>
                <p className="mt-0.5 text-xs text-slate">
                  Select supplies from your inventory or the Deskmate catalog. Admin is notified immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Order Lines */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-graphite">
                  Items to order
                </label>
                <button
                  type="button"
                  onClick={addLine}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-copper hover:text-ink cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add another item
                </button>
              </div>

              {lines.map((line) => (
                <div
                  key={line.id}
                  className="rounded-xl border border-outline-variant bg-ivory/50 p-3.5 space-y-2.5"
                >
                  <Select
                    value=""
                    onChange={(val) => handlePickPreset(line.id, val)}
                    placeholder="Pick from catalog or your inventory…"
                    options={[
                      ...catalogChoices.map((c) => ({
                        value: c.value,
                        label: c.label,
                      })),
                      { value: "__manual__", label: "Custom item (type manually)" },
                    ]}
                  />

                  <div className="grid grid-cols-12 items-center gap-2">
                    <input
                      required
                      value={line.name}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l) =>
                            l.id === line.id ? { ...l, name: e.target.value } : l
                          )
                        )
                      }
                      placeholder="Item name"
                      className="col-span-5 h-9 rounded-[8px] border border-outline-variant bg-white px-2.5 text-xs outline-none focus:border-ink"
                    />
                    <input
                      required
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
                      placeholder="Qty"
                      className="col-span-2 h-9 rounded-[8px] border border-outline-variant bg-white px-2 text-xs text-right tabular-nums outline-none focus:border-ink"
                    />
                    <input
                      type="number"
                      min={0}
                      value={line.unitPrice}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l) =>
                            l.id === line.id
                              ? { ...l, unitPrice: Math.max(0, Number(e.target.value) || 0) }
                              : l
                          )
                        )
                      }
                      placeholder="Price (₦)"
                      className="col-span-4 h-9 rounded-[8px] border border-outline-variant bg-white px-2 text-xs text-right tabular-nums outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      disabled={lines.length === 1}
                      onClick={() => removeLine(line.id)}
                      aria-label="Remove item"
                      className="col-span-1 inline-flex h-9 items-center justify-center rounded-lg text-slate hover:bg-error-container hover:text-error disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery Location & Note */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Delivery location
                </label>
                <Select
                  value={selectedLoc}
                  onChange={setSelectedLoc}
                  className="mt-1"
                  options={[
                    ...locations.map((loc) => ({ value: loc, label: loc })),
                    { value: "__custom__", label: "+ Custom location…" },
                  ]}
                />
                {selectedLoc === "__custom__" && (
                  <input
                    required
                    value={customLoc}
                    onChange={(e) => setCustomLoc(e.target.value)}
                    placeholder="e.g. Science Lab, Ikoyi Branch"
                    className="mt-2 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-xs outline-none focus:border-ink"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Delivery note (optional)
                </label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Deliver before Friday morning"
                  className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-xs outline-none focus:border-ink"
                />
              </div>
            </div>

            {/* Footer Total & Actions */}
            <div className="flex flex-col gap-3 border-t border-outline-variant pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] text-slate">
                  Estimated total ({validLines.length} line{validLines.length === 1 ? "" : "s"})
                </p>
                <p className="font-serif text-3xl font-semibold text-ink tabular-nums">
                  {formatNaira(totalAmount)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {validLines.length > 0 && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-lowest px-4 text-xs font-semibold text-ink hover:bg-surface-low"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-copper" />
                    WhatsApp
                  </a>
                )}
                <button
                  type="submit"
                  disabled={submitting || validLines.length === 0}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5 text-light-copper" />
                  {submitting ? "Placing…" : "Place order"}
                </button>
              </div>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
