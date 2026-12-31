"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag } from "lucide-react";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { useOrderList } from "@/features/order-list/OrderListProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/bundles", label: "Bundles" },
  { href: "/#customer-dashboard", label: "Schools & offices" },
  { href: "/about", label: "About" },
];

interface SignedInSession {
  dashboardHref: "/admin" | "/app";
  name: string;
  avatarUrl: string | null;
  roleLabel: string;
}

export function StorefrontHeader() {
  const pathname = usePathname();
  const { totalCount, openDrawer } = useOrderList();
  const [session, setSession] = useState<SignedInSession | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let active = true;
    const supabase = createSupabaseBrowserClient();

    async function loadSession() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user || !active) {
          if (active) setSession(null);
          return;
        }

        const { data: adminRow } = await supabase
          .from("admins")
          .select("full_name, role")
          .eq("user_id", user.id)
          .maybeSingle();

        const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
        const name =
          adminRow?.full_name ||
          meta.full_name ||
          user.email?.split("@")[0] ||
          "Account";

        if (active) {
          setSession({
            dashboardHref: adminRow ? "/admin" : "/app",
            name,
            avatarUrl: meta.avatar_url ?? null,
            roleLabel: adminRow ? "Admin" : "Dashboard",
          });
        }
      } catch {
        // Keep guest header on error
      }
    }

    void loadSession();
    const { data: subscription } = supabase.auth.onAuthStateChange(() => {
      void loadSession();
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant/60 bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="shrink-0 focus-visible:outline-none">
            <DeskmateLogo animated size="sm" />
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => {
              const active =
                link.href !== "/#customer-dashboard" &&
                (pathname === link.href || pathname.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-[13px] font-medium transition-colors whitespace-nowrap",
                    active
                      ? "text-ink font-semibold"
                      : "text-on-surface-variant hover:text-ink"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/shop"
            aria-label="Search catalog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-outline-variant/80 bg-surface-lowest text-ink transition-colors hover:border-copper/40 hover:bg-surface-low"
          >
            <Search className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-outline-variant/80 bg-surface-lowest px-3 text-[13px] font-medium text-ink transition-colors hover:border-copper/40 hover:bg-surface-low cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-copper" />
            <span className="hidden sm:inline">Order list</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-semibold text-white tabular-nums">
              {totalCount}
            </span>
          </button>

          {session ? (
            <Link
              href={session.dashboardHref}
              title={`Return to ${session.roleLabel} dashboard (${session.name})`}
              className="group inline-flex h-9 items-center gap-2 rounded-full border border-outline-variant bg-surface-lowest pl-1 pr-3 text-xs font-semibold text-ink transition-colors hover:border-copper/50 hover:bg-surface-low"
            >
              {session.avatarUrl ? (
                <span className="h-7 w-7 overflow-hidden rounded-full border border-copper/40 bg-deep-ink shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={session.avatarUrl}
                    alt={session.name}
                    className="h-full w-full object-cover"
                  />
                </span>
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-deep-ink font-serif text-sm font-semibold text-light-copper">
                  {session.name.trim().charAt(0).toUpperCase() || "D"}
                </span>
              )}
              <span className="hidden max-w-[110px] truncate sm:inline">
                {session.roleLabel}
              </span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="hidden h-9 items-center justify-center rounded-[10px] border border-outline-variant/80 bg-surface-lowest px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-copper/45 hover:bg-surface-low whitespace-nowrap sm:inline-flex"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center justify-center rounded-[10px] bg-ink px-4 text-[13px] font-semibold text-white transition-colors hover:bg-deep-ink whitespace-nowrap"
              >
                Get started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
