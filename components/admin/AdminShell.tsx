"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Calendar, Menu, Plus, Search } from "lucide-react";
import { AdminSidebar } from "./AdminSidebar";
import { CommandPalette } from "./CommandPalette";
import { AdminAuthGuard } from "./AdminAuthGuard";
import { AdminProfileProvider } from "@/features/admin/AdminProfileProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Skip shell on /admin/login
  const isLogin = pathname === "/admin/login";

  useEffect(() => {
    if (isLogin || !isSupabaseConfigured()) return;
    let active = true;
    const supabase = createSupabaseBrowserClient();
    void supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("scope", "admin")
      .eq("is_read", false)
      .then(({ count }) => {
        if (active && typeof count === "number") {
          setUnreadCount(count);
        }
      });
    return () => {
      active = false;
    };
  }, [isLogin, pathname]);

  useEffect(() => {
    if (isLogin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLogin]);

  if (isLogin) {
    return <>{children}</>;
  }

  return (
    <AdminAuthGuard>
      <AdminProfileProvider>
        <div className="flex min-h-screen bg-ivory text-graphite">
          <AdminSidebar
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-outline-variant/80 bg-ivory/90 px-4 backdrop-blur-md sm:px-8">
              <div className="flex flex-1 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-outline-variant bg-surface-lowest text-ink lg:hidden cursor-pointer"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="relative hidden h-10 w-full max-w-sm items-center justify-between rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-xs text-slate transition-colors hover:border-copper/45 sm:flex cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    <span>Search products, receipts, customer...</span>
                  </span>
                  <kbd className="rounded-md border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[10px] font-semibold text-slate">
                    ⌘K
                  </kbd>
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="hidden h-9 items-center gap-2 rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-xs font-medium text-on-surface-variant md:inline-flex">
                  <Calendar className="h-3.5 w-3.5 text-copper" />
                  Last 30 days
                </span>

                <Link
                  href="/admin/notifications"
                  aria-label="Notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-outline-variant bg-surface-lowest text-ink transition-colors hover:bg-surface-low"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-copper" />
                  )}
                </Link>

                <Link
                  href="/admin/sales"
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-ink px-3.5 text-xs font-semibold text-white transition-colors hover:bg-deep-ink"
                >
                  <Plus className="h-3.5 w-3.5 text-light-copper" />
                  <span>Record sale</span>
                </Link>
              </div>
            </header>

            <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
              {children}
            </main>
          </div>

          <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        </div>
      </AdminProfileProvider>
    </AdminAuthGuard>
  );
}
