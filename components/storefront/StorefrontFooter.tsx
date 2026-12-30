"use client";

import Link from "next/link";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { useMotionPreferences } from "@/components/motion/MotionPreferencesProvider";
import { BRAND } from "@/config/brand";

export function StorefrontFooter() {
  const { animationsEnabled, toggleAnimations } = useMotionPreferences();

  return (
    <footer className="border-t border-outline-variant/70 bg-ivory">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <DeskmateLogo variant="dark" size="sm" />
          <p className="text-xs text-slate">
            Quietly premium school and office stationery · {BRAND.location}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-on-surface-variant">
          <span className="tabular-nums text-slate">
            WhatsApp: {BRAND.whatsappDisplay}
          </span>
          <Link href="/shop" className="font-semibold text-ink transition-colors hover:text-copper">
            Catalog
          </Link>
          <Link href="/bundles" className="font-semibold text-ink transition-colors hover:text-copper">
            Bundles
          </Link>
          <Link href="/login" className="font-semibold text-ink transition-colors hover:text-copper">
            Customer sign in
          </Link>
          <button
            type="button"
            onClick={toggleAnimations}
            className="text-[11px] text-slate transition-colors hover:text-ink cursor-pointer"
          >
            Motion: {animationsEnabled ? "On" : "Off"}
          </button>
        </div>
      </div>
    </footer>
  );
}
