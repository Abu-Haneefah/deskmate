"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight, Plus, Search, SlidersHorizontal } from "lucide-react";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useOrderList } from "@/features/order-list/OrderListProvider";
import {
  CATALOG_CATEGORIES,
  CATALOG_PRODUCTS,
  type CatalogProduct,
} from "@/lib/catalog";
import { formatNaira } from "@/lib/format";
import { trackEvent } from "@/lib/track";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

type SortOption = "featured" | "price-asc" | "price-desc";

export default function ShopPage() {
  const { addItem } = useOrderList();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = CATALOG_PRODUCTS.filter((product) => {
      if (activeCategory !== "all" && product.categorySlug !== activeCategory) {
        return false;
      }
      if (inStockOnly) {
        const hasHealthyStock = product.options.some((opt) => opt.stockQuantity > 5);
        if (!hasHealthyStock) return false;
      }
      if (q) {
        const haystack = `${product.name} ${product.brand} ${product.categoryName} ${product.shortDescription}`.toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort(
        (a, b) => (a.options[0]?.price ?? 0) - (b.options[0]?.price ?? 0)
      );
    }
    if (sortBy === "price-desc") {
      return [...list].sort(
        (a, b) => (b.options[0]?.price ?? 0) - (a.options[0]?.price ?? 0)
      );
    }
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [query, activeCategory, inStockOnly, sortBy]);

  const handleQuickAdd = (product: CatalogProduct) => {
    const defaultOpt = product.options[0];
    if (!defaultOpt) return;
    addItem({
      id: defaultOpt.id,
      name: product.name,
      packSize: defaultOpt.label,
      basePrice: defaultOpt.price,
      tiers: defaultOpt.tiers,
      quantity: 1,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-graphite">
      <StorefrontHeader />

      <main className="flex-1">
        {/* Header Band */}
        <section className="paper-surface border-b border-outline-variant/70">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-copper">
              Catalog
            </p>
            <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-serif text-[38px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[48px]">
                  School &amp; office{" "}
                  <span className="italic font-normal text-copper">
                    essentials
                  </span>
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-on-surface-variant">
                  Choose single packs, boxes of 12, or bulk cartons. Build your
                  order list and send directly on WhatsApp.
                </p>
              </div>
              <p className="text-xs font-medium text-slate tabular-nums">
                Showing {filteredProducts.length} of {CATALOG_PRODUCTS.length} items
              </p>
            </div>

            {/* Search & Filters */}
            <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (e.target.value.length > 2) {
                      trackEvent({
                        eventType: "search",
                        searchQuery: e.target.value.slice(0, 80),
                      });
                    }
                  }}
                  placeholder="Search paper, pens, toners, brands..."
                  className="h-11 w-full rounded-[10px] border border-outline-variant bg-surface-lowest pl-10 pr-4 text-sm text-graphite outline-none transition-colors placeholder:text-slate focus:border-ink"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setInStockOnly((prev) => !prev)}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-[10px] border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                    inStockOnly
                      ? "border-ink bg-ink text-white"
                      : "border-outline-variant bg-surface-lowest text-ink hover:bg-surface-low"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  High stock only
                </button>

                <Select<SortOption>
                  value={sortBy}
                  onChange={setSortBy}
                  ariaLabel="Sort products"
                  align="right"
                  className="w-44"
                  options={[
                    { value: "featured", label: "Sort: Featured" },
                    { value: "price-asc", label: "Price: Low to high" },
                    { value: "price-desc", label: "Price: High to low" },
                  ]}
                />
              </div>
            </div>

            {/* Category Chips */}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  activeCategory === "all"
                    ? "border-ink bg-ink text-white"
                    : "border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/40 hover:text-ink"
                )}
              >
                All departments
              </button>
              {CATALOG_CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setActiveCategory(cat.slug)}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    activeCategory === cat.slug
                      ? "border-ink bg-ink text-white"
                      : "border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/40 hover:text-ink"
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Product Grid */}
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-lowest/70 px-6 py-16 text-center">
              <h2 className="font-serif text-3xl font-semibold text-ink">
                No supplies match your filter
              </h2>
              <p className="mt-2 text-sm text-on-surface-variant">
                Try clearing your search term or selecting all departments.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveCategory("all");
                  setInStockOnly(false);
                }}
                className="mt-5 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-xs font-semibold text-white cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {filteredProducts.map((product, idx) => {
                const defaultOpt = product.options[0];
                const isLow = (defaultOpt?.stockQuantity ?? 0) <= 5;

                return (
                  <motion.article
                    key={product.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: Math.min(idx, 5) * 0.02,
                      ease: MOTION.ease.paper,
                    }}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest transition-all duration-200 hover:-translate-y-1 hover:border-copper/45 hover:shadow-[0_14px_34px_-18px_rgba(28,26,74,0.16)]"
                  >
                    <Link
                      href={`/products/${product.slug}`}
                      className={cn(
                        "relative flex h-32 flex-col justify-between overflow-hidden bg-gradient-to-br sm:h-44",
                        product.accentTone,
                        !product.image && "p-3 sm:p-5"
                      )}
                    >
                      {product.image ? (
                        <>
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          />
                          <div className="relative z-10 flex items-center justify-between gap-1 p-2.5 sm:p-3.5">
                            <span className="hidden rounded-full bg-deep-ink/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-ivory backdrop-blur-sm tabular-nums sm:inline">
                              {defaultOpt?.sku}
                            </span>
                            <Badge variant={isLow ? "copper" : "success"}>
                              {isLow ? "Low stock" : "In stock"}
                            </Badge>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-1">
                            <span className="hidden text-[11px] font-semibold tracking-[0.06em] text-ink/55 tabular-nums sm:inline">
                              {defaultOpt?.sku}
                            </span>
                            <Badge variant={isLow ? "copper" : "success"}>
                              {isLow ? "Low stock" : "In stock"}
                            </Badge>
                          </div>
                          <div className="flex items-end justify-between gap-1">
                            <span className="font-serif text-xl font-semibold text-ink/85 sm:text-3xl">
                              {product.brand}
                            </span>
                            <span className="hidden rounded-full border border-ink/10 bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-ink sm:inline">
                              {product.options.length}{" "}
                              {product.options.length === 1 ? "option" : "options"}
                            </span>
                          </div>
                        </>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-3 sm:p-5">
                      <div>
                        <Link href={`/products/${product.slug}`}>
                          <h2 className="font-serif text-lg font-semibold leading-tight text-ink transition-colors group-hover:text-copper sm:text-2xl">
                            {product.name}
                          </h2>
                        </Link>
                        <p className="mt-1.5 hidden text-xs leading-relaxed text-on-surface-variant sm:block">
                          {product.shortDescription}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-1 sm:mt-4 sm:gap-2">
                          <span className="text-[15px] font-semibold text-ink tabular-nums sm:text-xl">
                            {formatNaira(defaultOpt?.price ?? 0)}
                          </span>
                          <span className="text-[10px] font-medium text-slate sm:text-[11px]">
                            {defaultOpt?.label}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 border-t border-outline-variant/60 pt-3 sm:mt-5 sm:gap-2 sm:pt-4">
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-[10px] bg-ink px-2 text-[11px] font-semibold text-white transition-colors hover:bg-deep-ink sm:h-10 sm:gap-1.5 sm:px-3.5 sm:text-xs cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0 text-light-copper" />
                          <span className="truncate">Add</span>
                          <span className="hidden sm:inline">to order list</span>
                        </button>
                        <Link
                          href={`/products/${product.slug}`}
                          aria-label={`View details for ${product.name}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-outline-variant bg-surface-low text-ink transition-colors hover:border-copper/40 hover:text-copper sm:h-10 sm:w-10"
                        >
                          <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <StorefrontFooter />
    </div>
  );
}
