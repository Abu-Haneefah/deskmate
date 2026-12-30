import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { BRAND } from "@/config/brand";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "About & Contact",
  description:
    "Learn about Deskmate Nigeria—premium school and office stationery supply and inventory management in Lagos.",
};

export default function AboutPage() {
  const whatsappUrl = buildWhatsAppMessageUrl(
    "Hello Deskmate, I have an inquiry about bulk school or office supply."
  );

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-graphite">
      <StorefrontHeader />

      <main className="flex-1">
        <section className="paper-surface border-b border-outline-variant/70">
          <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-20">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-copper">
              About Deskmate
            </p>
            <h1 className="mt-2 font-serif text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] text-ink sm:text-[54px]">
              Quietly dependable supplies for{" "}
              <span className="italic font-normal text-copper">
                Nigerian desks.
              </span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-on-surface-variant sm:text-lg">
              Deskmate serves schools, corporate offices, and discerning
              individuals across Lagos with consistent stock, transparent Naira
              pricing, bulk tiers, and numbered digital receipts. We keep
              ordering human and fast via WhatsApp—no payment gateway friction.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-16 space-y-10">
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-5">
              <MessageCircle className="h-5 w-5 text-copper" />
              <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
                WhatsApp desk
              </h2>
              <p className="mt-1 text-xs text-on-surface-variant tabular-nums">
                {BRAND.whatsappDisplay}
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-copper"
              >
                Start a chat <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-5">
              <Mail className="h-5 w-5 text-copper" />
              <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
                Email
              </h2>
              <p className="mt-1 text-xs text-on-surface-variant">{BRAND.email}</p>
              <p className="mt-3 text-xs text-slate">Quotes &amp; institutional orders</p>
            </div>

            <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-5">
              <MapPin className="h-5 w-5 text-copper" />
              <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
                Delivery hub
              </h2>
              <p className="mt-1 text-xs text-on-surface-variant">
                {BRAND.location}
              </p>
              <p className="mt-3 text-xs text-slate">
                VI, Lekki, Ikoyi, Ikeja, Yaba &amp; Surulere
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-outline-variant bg-deep-ink p-7 text-ivory sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-light-copper">
                <ShieldCheck className="h-4 w-4" />
                Institutional supply
              </p>
              <h2 className="font-serif text-3xl font-semibold text-ivory">
                Ready to stock your term or office?
              </h2>
              <p className="text-sm text-ivory/70">
                Build your list in the catalog and receive a confirmed total in minutes.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-copper px-5 text-sm font-semibold text-white transition-colors hover:bg-secondary"
            >
              Browse catalog
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <StorefrontFooter />
    </div>
  );
}
