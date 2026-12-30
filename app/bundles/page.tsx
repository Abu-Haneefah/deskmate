"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, MessageCircle, PackageCheck, Plus } from "lucide-react";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { Badge } from "@/components/ui/Badge";
import { useOrderList } from "@/features/order-list/OrderListProvider";
import { CATALOG_BUNDLES, type CatalogBundle } from "@/lib/catalog";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import { trackEvent } from "@/lib/track";
import { MOTION } from "@/config/motion";

export default function BundlesPage() {
  const { addItem } = useOrderList();
  const [bundles, setBundles] = useState<CatalogBundle[]>(CATALOG_BUNDLES);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem("deskmate-bundles-v1");
        if (raw) {
          const parsed = JSON.parse(raw) as Array<CatalogBundle & { published?: boolean }>;
          if (Array.isArray(parsed) && parsed.length > 0) {
            setBundles(parsed.filter((b) => b.published !== false));
          }
        }
      } catch {
        // Keep default seeded bundles
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleAddBundle = (bundle: CatalogBundle) => {
    addItem({
      id: bundle.id,
      name: bundle.name,
      packSize: `Bundle (${bundle.items.length} curated items)`,
      basePrice: bundle.price,
      quantity: 1,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-graphite">
      <StorefrontHeader />

      <main className="flex-1">
        <section className="paper-surface border-b border-outline-variant/70">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-copper">
              Curated Bundles
            </p>
            <h1 className="mt-2 font-serif text-[38px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[48px]">
              Starter packs for{" "}
              <span className="italic font-normal text-copper">
                terms &amp; teams
              </span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-on-surface-variant sm:text-base">
              Save on bundled school and office supplies. Need custom quantities
              for 50+ students or multiple branches? Send us a quote request on
              WhatsApp.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="grid gap-6 lg:grid-cols-3">
            {bundles.map((bundle, idx) => {
              const savings = bundle.regularValue - bundle.price;
              const whatsappUrl = buildWhatsAppOrderUrl({
                items: [
                  {
                    name: bundle.name,
                    packSize: `Bundle (${bundle.items.length} items)`,
                    quantity: 1,
                    unitPrice: bundle.price,
                  },
                ],
              });

              return (
                <motion.article
                  key={bundle.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: MOTION.duration.surface,
                    delay: idx * 0.07,
                    ease: MOTION.ease.paper,
                  }}
                  className="flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-lowest p-6 transition-all duration-200 hover:border-copper/45 hover:shadow-[0_14px_34px_-18px_rgba(28,26,74,0.16)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-low text-copper">
                        <PackageCheck className="h-5 w-5" />
                      </span>
                      <Badge variant={bundle.bundleType === "office" ? "ink" : "copper"}>
                        {bundle.bundleType === "office"
                          ? "Office pack"
                          : bundle.bundleType === "school"
                          ? "School pack"
                          : bundle.bundleType === "individual"
                          ? "Individual pack"
                          : `${bundle.bundleType.charAt(0).toUpperCase()}${bundle.bundleType.slice(1)} pack`}
                      </Badge>
                    </div>

                    <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight text-ink">
                      {bundle.name}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
                      {bundle.description}
                    </p>
                    <p className="mt-2 text-[11px] font-semibold text-copper">
                      Ideal for: {bundle.idealFor}
                    </p>

                    <div className="mt-5 space-y-2 border-t border-outline-variant/60 pt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                        Inside this pack
                      </p>
                      <ul className="space-y-2 text-xs">
                        {bundle.items.map((item) => (
                          <li
                            key={item.name}
                            className="flex items-start justify-between gap-3"
                          >
                            <span className="inline-flex items-start gap-1.5 text-graphite">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-copper" />
                              {item.name}
                            </span>
                            <span className="shrink-0 font-semibold text-slate tabular-nums">
                              {item.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-outline-variant/60 pt-5 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-2xl font-semibold text-ink tabular-nums">
                          {formatNaira(bundle.price)}
                        </span>
                        <span className="ml-2 text-xs text-slate line-through tabular-nums">
                          {formatNaira(bundle.regularValue)}
                        </span>
                      </div>
                      <Badge variant="success">Save {formatNaira(savings)}</Badge>
                    </div>

                    <div className="grid gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddBundle(bundle)}
                        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 text-light-copper" />
                        Add bundle to order list
                      </button>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent({
                            eventType: "whatsapp_click",
                            metadata: { bundle: bundle.name, total: bundle.price },
                          })
                        }
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-ink transition-colors hover:bg-sand"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-copper" />
                        Order on WhatsApp
                      </a>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>
      </main>

      <StorefrontFooter />
    </div>
  );
}
