"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  FileText,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { getEffectiveUnitPrice } from "@/lib/catalog";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import { trackEvent } from "@/lib/track";
import { MOTION } from "@/config/motion";
import { useOrderList } from "./OrderListProvider";

export function OrderListDrawer() {
  const {
    items,
    totalCount,
    estimatedTotal,
    isOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearList,
  } = useOrderList();

  const [customerName, setCustomerName] = useState("");
  const [organization, setOrganization] = useState("");
  const [location, setLocation] = useState("");

  const buildPayload = (isQuote: boolean) => ({
    isQuote,
    customerName: customerName.trim() || undefined,
    organization: organization.trim() || undefined,
    location: location.trim() || undefined,
    items: items.map((item) => ({
      name: item.name,
      packSize: item.packSize,
      quantity: item.quantity,
      unitPrice: getEffectiveUnitPrice(item.basePrice, item.tiers, item.quantity),
    })),
  });

  const handleSend = (isQuote: boolean) => {
    trackEvent({
      eventType: "whatsapp_click",
      metadata: {
        mode: isQuote ? "quote" : "order",
        itemCount: totalCount,
        total: estimatedTotal,
      },
    });
  };

  const orderUrl = buildWhatsAppOrderUrl(buildPayload(false));
  const quoteUrl = buildWhatsAppOrderUrl(buildPayload(true));

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Order list"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION.duration.fast }}
            onClick={closeDrawer}
            className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-outline-variant bg-ivory shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-outline-variant bg-surface-lowest px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-copper" />
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Order list
                </h2>
                {totalCount > 0 && (
                  <span className="rounded-full bg-copper-tint px-2 py-0.5 text-[11px] font-semibold text-on-copper-tint tabular-nums">
                    {totalCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close order list"
                className="rounded-lg p-1.5 text-slate transition-colors hover:bg-surface-low hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-outline-variant bg-surface-lowest text-copper">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <p className="mt-4 font-serif text-2xl font-semibold text-ink">
                    Your order list is empty
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-on-surface-variant">
                    Add packs, reams, or starter bundles to send a complete order
                    directly to our WhatsApp desk.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeDrawer}
                    className="mt-5 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-xs font-semibold text-white transition-colors hover:bg-deep-ink"
                  >
                    Browse catalog
                  </Link>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {items.map((item) => {
                      const unitPrice = getEffectiveUnitPrice(
                        item.basePrice,
                        item.tiers,
                        item.quantity
                      );
                      const hasBulkSavings = unitPrice < item.basePrice;

                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-outline-variant bg-surface-lowest p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-ink leading-snug">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-xs text-slate">
                                {item.packSize}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.name}`}
                              className="rounded-md p-1 text-slate transition-colors hover:bg-surface-low hover:text-error cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center rounded-[10px] border border-outline-variant bg-surface-low/60">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="flex h-8 w-8 items-center justify-center text-ink hover:bg-sand/70 rounded-l-[9px] cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-8 text-center text-xs font-semibold text-ink tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="flex h-8 w-8 items-center justify-center text-ink hover:bg-sand/70 rounded-r-[9px] cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="text-right">
                              <p className="text-sm font-semibold text-ink tabular-nums">
                                {formatNaira(unitPrice * item.quantity)}
                              </p>
                              {hasBulkSavings && (
                                <p className="text-[10px] font-semibold text-success tabular-nums">
                                  Bulk rate: {formatNaira(unitPrice)} each
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Delivery Details (optional) */}
                  <div className="rounded-xl border border-outline-variant bg-surface-lowest p-4 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                      Delivery details (optional)
                    </p>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your name"
                      className="h-9 w-full rounded-[8px] border border-outline-variant bg-ivory/60 px-3 text-xs text-graphite outline-none focus:border-ink"
                    />
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="School or office name"
                      className="h-9 w-full rounded-[8px] border border-outline-variant bg-ivory/60 px-3 text-xs text-graphite outline-none focus:border-ink"
                    />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Delivery area (e.g. Lekki, VI, Ikeja)"
                      className="h-9 w-full rounded-[8px] border border-outline-variant bg-ivory/60 px-3 text-xs text-graphite outline-none focus:border-ink"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Footer Actions */}
            {items.length > 0 && (
              <div className="border-t border-outline-variant bg-surface-lowest px-6 py-5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-on-surface-variant">
                    Estimated total
                  </span>
                  <span className="text-xl font-semibold text-ink tabular-nums">
                    {formatNaira(estimatedTotal)}
                  </span>
                </div>
                <p className="text-[11px] text-slate">
                  Ordering opens WhatsApp with your list pre-filled. Stock is
                  deducted only after confirmed sale.
                </p>

                <div className="grid gap-2">
                  <a
                    href={orderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleSend(false)}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink"
                  >
                    <MessageCircle className="h-4 w-4 text-light-copper" />
                    Order on WhatsApp
                  </a>
                  <div className="flex items-center gap-2">
                    <a
                      href={quoteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleSend(true)}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-ink transition-colors hover:bg-sand"
                    >
                      <FileText className="h-3.5 w-3.5 text-copper" />
                      Request a quote
                    </a>
                    <button
                      type="button"
                      onClick={clearList}
                      className="inline-flex h-9 items-center justify-center rounded-[10px] border border-outline-variant px-3 text-xs font-medium text-slate transition-colors hover:text-error cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
