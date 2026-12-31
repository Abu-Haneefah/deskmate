"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Check,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useOrderList } from "@/features/order-list/OrderListProvider";
import { getEffectiveUnitPrice, type CatalogProduct } from "@/lib/catalog";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import { trackEvent } from "@/lib/track";
import { cn } from "@/lib/utils";

export function ProductDetailClient({ product }: { product: CatalogProduct }) {
  const { addItem } = useOrderList();
  const [selectedId, setSelectedId] = useState(product.options[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);

  const selectedOption =
    product.options.find((opt) => opt.id === selectedId) ?? product.options[0];

  useEffect(() => {
    trackEvent({
      eventType: "product_view",
      metadata: { slug: product.slug, name: product.name },
    });
  }, [product.slug, product.name]);

  if (!selectedOption) return null;

  const effectiveUnitPrice = getEffectiveUnitPrice(
    selectedOption.price,
    selectedOption.tiers,
    quantity
  );
  const lineTotal = effectiveUnitPrice * quantity;
  const isLowStock = selectedOption.stockQuantity <= 5;
  const hasBulkDiscount = effectiveUnitPrice < selectedOption.price;

  const whatsappUrl = buildWhatsAppOrderUrl({
    items: [
      {
        name: product.name,
        packSize: selectedOption.label,
        quantity,
        unitPrice: effectiveUnitPrice,
      },
    ],
  });

  const handleAddToList = () => {
    addItem({
      id: selectedOption.id,
      name: product.name,
      packSize: selectedOption.label,
      basePrice: selectedOption.price,
      tiers: selectedOption.tiers,
      quantity,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to catalog
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        {/* Left: Product Photo / Editorial Plate */}
        <div className="lg:col-span-6 space-y-4">
          {product.image ? (
            <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest p-2.5 shadow-[0_18px_45px_-28px_rgba(23,21,59,0.22)]">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-low">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-white/40 bg-deep-ink/75 px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-ivory backdrop-blur-sm tabular-nums">
                    {selectedOption.sku}
                  </span>
                  <Badge variant={isLowStock ? "copper" : "success"}>
                    {isLowStock
                      ? `Low stock (${selectedOption.stockQuantity} left)`
                      : `In stock (${selectedOption.stockQuantity} available)`}
                  </Badge>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`flex min-h-[340px] flex-col justify-between rounded-2xl border border-outline-variant bg-gradient-to-br ${product.accentTone} p-8 sm:min-h-[420px]`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.08em] text-ink/60 tabular-nums">
                  {selectedOption.sku}
                </span>
                <Badge variant={isLowStock ? "copper" : "success"}>
                  {isLowStock
                    ? `Low stock (${selectedOption.stockQuantity} left)`
                    : `In stock (${selectedOption.stockQuantity} available)`}
                </Badge>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-copper">
                  {product.categoryName}
                </p>
                <p className="font-serif text-5xl font-semibold text-ink sm:text-6xl">
                  {product.brand}
                </p>
                <p className="text-sm font-medium text-ink/65">
                  {selectedOption.label}
                </p>
              </div>
            </div>
          )}

          {/* Specifications */}
          <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Specifications
            </h2>
            <dl className="mt-4 divide-y divide-outline-variant/60 text-sm">
              {product.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <dt className="text-on-surface-variant">{spec.label}</dt>
                  <dd className="font-semibold text-ink">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Right: Pack Options, Bulk Tiers & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{product.brand}</Badge>
              {product.badge && <Badge variant="ink">{product.badge}</Badge>}
            </div>
            <h1 className="mt-3 font-serif text-[38px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[46px]">
              {product.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-on-surface-variant sm:text-base">
              {product.description}
            </p>
          </div>

          {/* Pack Option Selector */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate">
              Select pack option
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {product.options.map((opt) => {
                const active = opt.id === selectedOption.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(opt.id);
                      setQuantity(1);
                    }}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer",
                      active
                        ? "border-ink bg-surface-lowest ring-1 ring-ink shadow-sm"
                        : "border-outline-variant bg-surface-lowest/70 hover:border-copper/45"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {opt.label}
                      </span>
                      {active && <Check className="h-4 w-4 text-copper" />}
                    </div>
                    <span className="mt-1 text-base font-semibold text-ink tabular-nums">
                      {formatNaira(opt.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bulk Price Tiers */}
          {selectedOption.tiers.length > 0 && (
            <div className="rounded-xl border border-outline-variant bg-surface-lowest p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate">
                Bulk price tiers
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {selectedOption.tiers.map((tier) => {
                  const unlocked = quantity >= tier.minQuantity;
                  return (
                    <div
                      key={tier.minQuantity}
                      className={cn(
                        "flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors",
                        unlocked
                          ? "border-copper/40 bg-copper-tint/70 text-on-copper-tint"
                          : "border-outline-variant/60 bg-surface-low/50 text-on-surface-variant"
                      )}
                    >
                      <span className="font-semibold">
                        {tier.minQuantity}+ units
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatNaira(tier.unitPrice)} / ea
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Total */}
          <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate">Quantity</p>
                <div className="mt-1.5 inline-flex items-center rounded-[10px] border border-outline-variant bg-surface-low/60">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-10 w-10 items-center justify-center text-ink hover:bg-sand/70 rounded-l-[9px] cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-12 text-center text-sm font-semibold text-ink tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="flex h-10 w-10 items-center justify-center text-ink hover:bg-sand/70 rounded-r-[9px] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs font-medium text-slate">
                  {hasBulkDiscount ? "Bulk rate applied" : "Estimated total"}
                </p>
                <p className="mt-0.5 text-3xl font-semibold tracking-[-0.02em] text-ink tabular-nums">
                  {formatNaira(lineTotal)}
                </p>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAddToList}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4 text-light-copper" />
                Add to order list
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent({
                    eventType: "whatsapp_click",
                    metadata: {
                      product: product.name,
                      packSize: selectedOption.label,
                      quantity,
                      total: lineTotal,
                    },
                  })
                }
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] border border-outline-variant bg-surface-low px-5 text-sm font-semibold text-ink transition-colors hover:bg-sand"
              >
                <MessageCircle className="h-4 w-4 text-copper" />
                Order on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
