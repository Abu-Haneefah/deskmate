"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  LayoutGrid,
  Package,
  Search,
  Settings,
  Sparkles,
  Store,
} from "lucide-react";
import { MOTION } from "@/config/motion";

const COMMAND_ITEMS = [
  { label: "Overview", hint: "Admin dashboard home", href: "/admin", icon: LayoutGrid },
  { label: "AI insights", hint: "Gemini executive briefings & alerts", href: "/admin/insights", icon: Sparkles },
  {
    label: "Products & inventory sheet",
    hint: "Edit prices, stock, and upload photos",
    href: "/admin/products",
    icon: Package,
  },
  {
    label: "Store settings",
    hint: "WhatsApp number, low-stock level, receipts",
    href: "/admin/settings",
    icon: Settings,
  },
  { label: "View live storefront", hint: "Open public home page", href: "/", icon: Store },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) return;
    const id = window.setTimeout(() => setQuery(""), 0);
    return () => window.clearTimeout(id);
  }, [open]);

  const filtered = COMMAND_ITEMS.filter((item) =>
    `${item.label} ${item.hint}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleSelect = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 sm:pt-28"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION.duration.fast }}
            onClick={onClose}
            className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-outline-variant px-4 py-3">
              <Search className="h-4 w-4 text-copper" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to page, product, or setting..."
                className="w-full bg-transparent text-sm text-graphite outline-none placeholder:text-slate"
              />
              <kbd className="rounded-md border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[10px] font-semibold text-slate">
                ESC
              </kbd>
            </div>

            <div className="max-h-72 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate">
                  No matching commands
                </p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => handleSelect(item.href)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-low cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-low text-copper">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-ink">
                            {item.label}
                          </span>
                          <span className="block text-xs text-slate">
                            {item.hint}
                          </span>
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate" />
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
