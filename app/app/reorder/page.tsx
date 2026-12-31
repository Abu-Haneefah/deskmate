"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Plus, Send } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import { PlaceOrderModal } from "@/components/customer/PlaceOrderModal";
import {
  suggestedReorderQty,
  useCustomerPortal,
} from "@/features/customer/CustomerPortalProvider";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

export default function CustomerReorderPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { profile, items, recordPlacedOrder } = useCustomerPortal();
  const [note, setNote] = useState("");
  const [placing, setPlacing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [selected, setSelected] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const item of items) {
      if (item.quantity <= item.reorderLevel) {
        map[item.id] = suggestedReorderQty(item);
      }
    }
    return map;
  });

  const chosenItems = items.filter((i) => (selected[i.id] ?? 0) > 0);
  const estimatedTotal = chosenItems.reduce(
    (sum, i) => sum + (selected[i.id] ?? 0) * i.lastCost,
    0
  );

  const whatsappUrl = buildWhatsAppOrderUrl({
    organization: profile.organizationName,
    items: chosenItems.map((i) => ({
      name: i.name,
      packSize: i.unit,
      quantity: selected[i.id] ?? 1,
      unitPrice: i.lastCost,
    })),
  });

  const handlePlaceOrder = async () => {
    if (chosenItems.length === 0) {
      toast({
        title: "Select at least one item",
        description: "Set an order quantity greater than 0 for any item below.",
        variant: "error",
      });
      return;
    }

    const ok = await confirm({
      title: "Submit order to Deskmate?",
      description:
        "This sends your order directly to the Deskmate admin notification center so our team can confirm and prepare your invoice/receipt.",
      summary: [
        { label: "Workspace", value: profile.organizationName },
        { label: "Items", value: `${chosenItems.length} supply lines` },
        { label: "Estimated total", value: formatNaira(estimatedTotal) },
        ...(note.trim() ? [{ label: "Note", value: note.trim() }] : []),
      ],
      confirmLabel: "Place order",
      variant: "copper",
    });
    if (!ok) return;

    setPlacing(true);
    try {
      const res = await fetch("/api/orders/place", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          organizationName: profile.organizationName,
          accountType: profile.accountType,
          phone: profile.phone,
          note: note.trim(),
          items: chosenItems.map((i) => ({
            name: i.name,
            quantity: selected[i.id] ?? 1,
            unit: i.unit,
            unitPrice: i.lastCost,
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
          title: "Could not send order notification",
          description: data.error || "Please try again or send via WhatsApp.",
          variant: "error",
        });
        return;
      }

      const ref = data.orderRef || `ORD-${new Date().getFullYear()}`;
      recordPlacedOrder({
        orderRef: ref,
        itemsCount: chosenItems.reduce((sum, i) => sum + (selected[i.id] ?? 0), 0),
        totalAmount: data.totalAmount ?? estimatedTotal,
        note: note.trim(),
      });

      toast({
        title: "Order placed!",
        description: `Order ${ref} sent to Deskmate admin. We'll confirm shortly.`,
        variant: "copper",
      });
      setNote("");
      setSelected({});
    } catch (err) {
      toast({
        title: "Order failed",
        description: err instanceof Error ? err.message : "Network error.",
        variant: "error",
      });
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Reorder <span className="italic font-normal text-copper">list</span>
          </>
        }
        description="Adjust quantities below and place your order directly from your dashboard — Deskmate admin is notified immediately."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
            >
              <Plus className="h-4 w-4 text-light-copper" />
              New order form
            </button>
            {chosenItems.length > 0 && (
              <button
                type="button"
                disabled={placing}
                onClick={() => void handlePlaceOrder()}
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-copper/40 bg-copper-tint/60 px-4 text-xs font-semibold text-on-copper-tint hover:bg-copper-tint disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5 text-copper" />
                {placing ? "Placing order…" : `Order selected (${formatNaira(estimatedTotal)})`}
              </button>
            )}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-outline-variant bg-surface-lowest px-4 text-xs font-semibold text-ink hover:bg-surface-low"
            >
              <MessageCircle className="h-4 w-4 text-copper" />
              Send on WhatsApp
            </a>
          </div>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="h-5 w-5" />}
          title="No items in your reorder list"
          description="Add supplies in My Inventory first, then place orders straight from here."
          action={
            <Link
              href="/app/inventory"
              className="inline-flex h-10 items-center rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink"
            >
              Go to My Inventory
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                  <th className="px-5 py-3">Item</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-right">In stock</th>
                  <th className="px-4 py-3 text-right">Unit price</th>
                  <th className="px-4 py-3 text-right">Order qty</th>
                  <th className="px-5 py-3 text-right">Est. subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {items.map((item) => {
                  const qty = selected[item.id] ?? 0;
                  const isLow = item.quantity <= item.reorderLevel;
                  return (
                    <tr key={item.id} className="hover:bg-surface-low/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{item.name}</span>
                          {isLow && <Badge variant="copper">Low</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate">{item.location}</td>
                      <td className="px-4 py-3.5 text-right text-graphite tabular-nums">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate tabular-nums">
                        {formatNaira(item.lastCost)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <input
                          type="number"
                          min={0}
                          value={qty}
                          onChange={(e) =>
                            setSelected((prev) => ({
                              ...prev,
                              [item.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="h-8 w-20 rounded-[8px] border border-outline-variant bg-white px-2 text-right font-semibold text-ink tabular-nums outline-none focus:border-copper"
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-ink tabular-nums">
                        {formatNaira(qty * item.lastCost)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-outline-variant bg-surface-low/50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional delivery note (e.g. Deliver before Friday morning)"
              className="h-9 w-full max-w-sm rounded-[8px] border border-outline-variant bg-white px-3 text-xs outline-none focus:border-ink"
            />
            <div className="text-right">
              <p className="text-[11px] text-slate">
                {chosenItems.length} {chosenItems.length === 1 ? "item" : "items"} selected
              </p>
              <p className="font-serif text-2xl font-semibold text-ink tabular-nums">
                {formatNaira(estimatedTotal)}
              </p>
            </div>
          </div>
        </div>
      )}

      <PlaceOrderModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
