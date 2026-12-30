"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  FolderOpen,
  MessageSquare,
  PenLine,
  Plus,
  Printer,
} from "lucide-react";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { PenUnderline } from "@/components/motion/PenUnderline";
import { useOrderList } from "@/features/order-list/OrderListProvider";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { trackEvent } from "@/lib/track";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

const CATEGORIES = [
  {
    name: "Writing",
    subtitle: "Markers, pens & highlighters",
    icon: PenLine,
    href: "/shop",
  },
  {
    name: "Paper & books",
    subtitle: "A4 reams & exercise books",
    icon: BookOpen,
    href: "/shop",
  },
  {
    name: "Desk & office",
    subtitle: "Staplers, files & organizers",
    icon: FolderOpen,
    href: "/shop",
  },
  {
    name: "Printing",
    subtitle: "Printers, ink & toner",
    icon: Printer,
    href: "/shop",
  },
  {
    name: "School essentials",
    subtitle: "Geometry sets & calculators",
    icon: Calculator,
    href: "/shop",
  },
];

interface HomeFeaturedPack {
  id: string;
  slug: string;
  filter: "paper" | "writing" | "desk";
  category: string;
  name: string;
  meta: string;
  price: number;
  packLabel: string;
  image: string;
}

const FEATURED_PACKS: HomeFeaturedPack[] = [
  {
    id: "double-a-ream",
    slug: "double-a-a4-paper",
    filter: "paper",
    category: "Paper & books",
    name: "Double A A4 Paper (80gsm)",
    meta: "500 sheets · From ₦8,900/ream for 10+",
    price: 9500,
    packLabel: "Ream",
    image: "/images/prod-a4-paper.jpg",
  },
  {
    id: "bic-box-50",
    slug: "bic-cristal-pens",
    filter: "writing",
    category: "Writing",
    name: "Bic Cristal Ballpoint Pens",
    meta: "Blue ink · From ₦3,800/pack for 10+",
    price: 4200,
    packLabel: "Pack of 50",
    image: "/images/prod-bic-pens.jpg",
  },
  {
    id: "exb-40-pack",
    slug: "40-leaf-exercise-books",
    filter: "paper",
    category: "Paper & books",
    name: "40-Leaf Exercise Books",
    meta: "Ruled · From ₦3,200/pack for 10+",
    price: 3600,
    packLabel: "Pack of 12",
    image: "/images/prod-exercise-books.jpg",
  },
  {
    id: "stp-unit",
    slug: "heavy-duty-desk-stapler",
    filter: "desk",
    category: "Desk & office",
    name: "Heavy-Duty Metal Stapler",
    meta: "Includes 1,000 staples · 50-sheet capacity",
    price: 11800,
    packLabel: "Unit",
    image: "/images/prod-stapler.jpg",
  },
];

const HOME_BUNDLES = [
  {
    id: "primary-secondary-term-pack",
    eyebrow: "Back-to-school bundle",
    title: "Primary & Secondary Term Pack",
    description:
      "12 exercise books (60 leaves), 20 ballpoint pens, geometry set, scientific calculator, and whiteboard markers.",
    price: 28500,
  },
  {
    id: "executive-office-desk-starter",
    eyebrow: "Office starter pack",
    title: "Executive Office Desk Starter",
    description:
      "1 box of Double A A4 paper (5 reams), 50 office pens, heavy-duty stapler, box files, and highlighters.",
    price: 64000,
  },
];

type PackFilter = "all" | "paper" | "writing";

export default function HomePage() {
  const { addItem } = useOrderList();
  const [packFilter, setPackFilter] = useState<PackFilter>("all");

  const whatsappUrl = buildWhatsAppMessageUrl(
    "Hello Deskmate, I would like to place a stationery order."
  );

  const visiblePacks =
    packFilter === "all"
      ? FEATURED_PACKS
      : FEATURED_PACKS.filter((p) => p.filter === packFilter);

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-graphite">
      <StorefrontHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-outline-variant/60 bg-ivory">
          <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-12 lg:gap-12">
            <motion.div
              className="lg:col-span-6 space-y-6"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: MOTION.duration.editorial, ease: MOTION.ease.paper }}
            >
              <div className="inline-flex items-center gap-2.5 text-xs font-medium text-copper">
                <span className="h-[1px] w-6 bg-copper" />
                <span>Lagos · Schools, Offices &amp; Homes</span>
              </div>

              <h1 className="font-serif text-[42px] font-medium leading-[1.08] tracking-[-0.02em] text-ink sm:text-[52px] lg:text-[56px]">
                Everything you need for the{" "}
                <PenUnderline delay={0.35}>
                  <span className="italic font-normal text-copper">desk,</span>
                </PenUnderline>{" "}
                the classroom and the office.
              </h1>

              <p className="max-w-[490px] text-sm leading-[1.7] text-on-surface-variant sm:text-[15px]">
                Choose unit, pack, or box quantities in naira and send your order
                directly on WhatsApp. Sign in to track your own supplies and get
                low-stock alerts before resumption.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/shop"
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-ink px-6 text-xs font-semibold text-white transition-colors hover:bg-deep-ink sm:text-sm"
                >
                  <span>Browse stationery</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent({
                      eventType: "whatsapp_click",
                      metadata: { source: "hero" },
                    })
                  }
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-outline-variant bg-surface-lowest px-5 text-xs font-semibold text-ink transition-colors hover:border-copper/40 hover:bg-surface-low sm:text-sm"
                >
                  <MessageSquare className="h-4 w-4 text-copper" />
                  <span>Order on WhatsApp</span>
                </a>
              </div>

              <div className="grid max-w-lg grid-cols-3 gap-4 border-t border-outline-variant/70 pt-5">
                <div>
                  <p className="text-xs font-semibold text-ink">Bulk price tiers</p>
                  <p className="mt-0.5 text-[11px] text-slate">Save from 10+ packs</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink">Branded receipts</p>
                  <p className="mt-0.5 text-[11px] text-slate">Auto-saved to your account</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink">Low-stock alerts</p>
                  <p className="mt-0.5 text-[11px] text-slate">One-tap WhatsApp reorder</p>
                </div>
              </div>
            </motion.div>

            {/* Framed Editorial Desk Photograph */}
            <motion.div
              className="lg:col-span-6"
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: MOTION.duration.editorial,
                delay: 0.12,
                ease: MOTION.ease.paper,
              }}
            >
              <div className="rounded-2xl border border-outline-variant/80 bg-surface-lowest p-2.5 shadow-[0_18px_45px_-28px_rgba(23,21,59,0.22)]">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-low">
                  <Image
                    src="/images/hero-desk.jpg"
                    alt="Curated Deskmate navy hardcover notebook, white paper ream, copper pens, and navy metal stapler on warm cream linen"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Shop by category */}
        <section className="border-b border-outline-variant/50 bg-surface-low/55 py-12 sm:py-14">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[34px]">
                  Shop by category
                </h2>
                <p className="mt-0.5 text-xs text-slate sm:text-sm">
                  Curated essentials for classrooms, admin offices, and home study.
                </p>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition-colors hover:text-copper"
              >
                View full catalog
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {CATEGORIES.map((category, idx) => {
                const Icon = category.icon;
                return (
                  <motion.div
                    key={category.name}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={MOTION.viewport}
                    transition={{
                      duration: MOTION.duration.surface,
                      delay: idx * 0.04,
                      ease: MOTION.ease.paper,
                    }}
                  >
                    <Link
                      href={category.href}
                      className="group flex h-full flex-col rounded-xl border border-outline-variant/75 bg-surface-lowest p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-copper/45 hover:shadow-[0_10px_24px_-16px_rgba(28,26,74,0.16)]"
                    >
                      <Icon className="h-5 w-5 text-copper transition-transform duration-200 group-hover:scale-105" />
                      <h3 className="mt-3.5 text-sm font-semibold text-ink">
                        {category.name}
                      </h3>
                      <p className="mt-1 text-[11px] leading-snug text-slate">
                        {category.subtitle}
                      </p>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Featured packs */}
        <section className="bg-ivory py-14 sm:py-16">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[34px]">
                  Featured packs
                </h2>
                <p className="mt-0.5 text-xs text-slate sm:text-sm">
                  Select a pack size to add to your WhatsApp order list.
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 self-start sm:self-auto">
                {(
                  [
                    { key: "all", label: "All items" },
                    { key: "paper", label: "Paper" },
                    { key: "writing", label: "Writing" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPackFilter(tab.key)}
                    className={cn(
                      "rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                      packFilter === tab.key
                        ? "bg-ink text-white"
                        : "border border-outline-variant/80 bg-surface-lowest text-on-surface-variant hover:border-copper/40 hover:text-ink"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {visiblePacks.map((pack, idx) => (
                <motion.article
                  key={pack.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={MOTION.viewport}
                  transition={{
                    duration: MOTION.duration.surface,
                    delay: idx * 0.05,
                    ease: MOTION.ease.paper,
                  }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-outline-variant/80 bg-surface-lowest transition-all duration-200 hover:-translate-y-1 hover:border-copper/40 hover:shadow-[0_14px_30px_-18px_rgba(28,26,74,0.16)]"
                >
                  <Link
                    href={`/products/${pack.slug}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-surface-low"
                  >
                    <Image
                      src={pack.image}
                      alt={pack.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
                    <div>
                      <p className="text-[10px] font-medium text-copper sm:text-[11px]">
                        {pack.category}
                      </p>
                      <Link href={`/products/${pack.slug}`}>
                        <h3 className="mt-1 text-[13px] font-semibold leading-snug text-ink transition-colors group-hover:text-copper sm:text-[15px]">
                          {pack.name}
                        </h3>
                      </Link>
                      <p className="mt-1 hidden text-[11px] leading-relaxed text-slate tabular-nums sm:block">
                        {pack.meta}
                      </p>
                    </div>

                    <div className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[14px] font-semibold text-ink tabular-nums sm:text-[17px]">
                          {formatNaira(pack.price)}
                        </span>
                        <span className="rounded-full border border-outline-variant/80 bg-surface-low/60 px-2 py-0.5 text-[10px] font-medium text-on-surface-variant sm:px-2.5 sm:text-[11px]">
                          {pack.packLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          addItem({
                            id: pack.id,
                            name: pack.name,
                            packSize: pack.packLabel,
                            basePrice: pack.price,
                            quantity: 1,
                          })
                        }
                        className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-[10px] bg-ink px-2 text-[11px] font-semibold text-white transition-colors hover:bg-deep-ink sm:h-10 sm:gap-1.5 sm:text-xs cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 text-light-copper shrink-0" />
                        <span className="truncate">Add to order list</span>
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* Starter bundles */}
        <section className="border-t border-outline-variant/50 bg-ivory py-12 sm:py-16">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div>
              <h2 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[34px]">
                Starter bundles
              </h2>
              <p className="mt-0.5 text-xs text-slate sm:text-sm">
                Ready-to-order packs built for school resumption and office restocks.
              </p>
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">
              {HOME_BUNDLES.map((bundle) => (
                <div
                  key={bundle.id}
                  className="flex flex-col justify-between rounded-2xl border border-outline-variant/80 bg-surface-low/75 p-6 sm:p-7"
                >
                  <div>
                    <p className="text-[11px] font-medium text-copper">
                      {bundle.eyebrow}
                    </p>
                    <h3 className="mt-1.5 font-serif text-[26px] font-medium leading-tight text-ink sm:text-[28px]">
                      {bundle.title}
                    </h3>
                    <p className="mt-2 max-w-lg text-xs leading-relaxed text-on-surface-variant sm:text-[13px]">
                      {bundle.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4">
                    <span className="text-xl font-semibold text-ink tabular-nums">
                      {formatNaira(bundle.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addItem({
                          id: bundle.id,
                          name: bundle.title,
                          packSize: bundle.eyebrow,
                          basePrice: bundle.price,
                          quantity: 1,
                        })
                      }
                      className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-5 text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
                    >
                      Order bundle
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Customer Inventory Dashboard CTA Banner — Deep Ink */}
        <section
          id="customer-dashboard"
          className="bg-deep-ink py-14 text-ivory sm:py-16"
        >
          <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2.5">
              <p className="text-xs font-medium text-light-copper">
                Customer inventory dashboard
              </p>
              <h2 className="font-serif text-[32px] font-medium leading-[1.12] tracking-[-0.015em] text-ivory sm:text-[40px]">
                Never run out of markers, paper,
                <br className="hidden sm:block" /> or toner before{" "}
                <span className="italic font-normal text-light-copper">
                  resumption.
                </span>
              </h2>
              <p className="text-xs leading-relaxed text-ivory/70 sm:text-sm">
                Schools and offices use Deskmate to log daily supply usage, track
                spending by term, and receive low-stock alerts with one-tap
                WhatsApp reordering.
              </p>
            </div>

            <Link
              href="/register"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-[10px] bg-surface-lowest px-6 text-xs font-semibold text-ink transition-colors hover:bg-ivory sm:text-sm md:self-center"
            >
              <span>Create free account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <StorefrontFooter />
    </div>
  );
}
