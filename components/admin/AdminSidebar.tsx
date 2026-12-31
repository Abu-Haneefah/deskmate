"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  BarChart3,
  FileText,
  LayoutGrid,
  LogOut,
  Package,
  PlusCircle,
  ReceiptText,
  Settings,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useAdminProfile } from "@/features/admin/AdminProfileProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  exact?: boolean;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/revenue", label: "Revenue", icon: TrendingUp },
  { href: "/admin/insights", label: "AI insights", icon: Sparkles },
  { href: "/admin/products", label: "Products & stock", icon: Package },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/sales", label: "Record sale", icon: PlusCircle },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/invoices", label: "Invoices", icon: FileText },
  { href: "/admin/receipts", label: "Receipts", icon: ReceiptText },
  { href: "/admin/expenses", label: "Expenses", icon: Wallet },
  { href: "/admin/analytics", label: "Analytics & logs", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface AdminSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AdminSidebar({
  mobileOpen = false,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { confirm } = useConfirm();
  const { profile } = useAdminProfile();
  const initials = profile.fullName.trim().charAt(0).toUpperCase() || "D";
  const [openOrdersCount, setOpenOrdersCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let active = true;
    const timer = window.setTimeout(() => {
      const supabase = createSupabaseBrowserClient();
      void Promise.all([
        supabase
          .from("customer_orders")
          .select("id", { count: "exact", head: true })
          .not("status", "in", "(delivered,cancelled)"),
        supabase
          .from("product_variants")
          .select("stock_quantity, low_stock_threshold, is_active"),
      ]).then(([ordersRes, variantsRes]) => {
        if (!active) return;
        if (typeof ordersRes.count === "number") {
          setOpenOrdersCount(ordersRes.count);
        }
        if (variantsRes.data) {
          const low = variantsRes.data.filter(
            (v) =>
              v.is_active &&
              Number(v.stock_quantity) <= Number(v.low_stock_threshold ?? 5)
          ).length;
          setLowStockCount(low);
        }
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pathname]);

  const handleLogout = async () => {
    const ok = await confirm({
      title: "Sign out of Super Admin?",
      description:
        "You will be returned to the admin sign-in screen. Any unsaved edits in the inventory sheet will be discarded.",
      confirmLabel: "Log out",
      cancelLabel: "Stay signed in",
      variant: "copper",
    });
    if (ok) {
      if (isSupabaseConfigured()) {
        try {
          const supabase = createSupabaseBrowserClient();
          await supabase.auth.signOut();
        } catch {
          // Ignore sign-out errors if no active session
        }
      }
      router.push("/admin/login");
      router.refresh();
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-deep-ink text-ivory">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/" className="focus-visible:outline-none">
            <DeskmateLogo variant="light" size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-light-copper/35 bg-copper/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.04em] text-light-copper">
              Admin
            </span>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close sidebar"
                className="rounded-lg p-1 text-ivory/70 hover:bg-white/10 lg:hidden cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <nav className="space-y-1 px-3 py-5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "relative flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "text-ivory"
                    : "text-ivory/65 hover:bg-white/[0.05] hover:text-ivory"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="admin-sidebar-active"
                    transition={MOTION.spring.snappy}
                    className="absolute inset-0 rounded-[10px] bg-white/10 ring-1 ring-white/10"
                  />
                )}
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-copper" />
                )}

                <span className="relative z-10 flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      isActive ? "text-light-copper" : "text-ivory/50"
                    )}
                  />
                  <span>{item.label}</span>
                </span>

                {(item.href === "/admin/orders"
                  ? openOrdersCount > 0
                  : item.href === "/admin/products"
                    ? lowStockCount > 0
                    : item.badge !== undefined) && (
                  <span className="relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-copper px-1.5 text-[11px] font-semibold text-white tabular-nums">
                    {item.href === "/admin/orders"
                      ? openOrdersCount
                      : item.href === "/admin/products"
                        ? lowStockCount
                        : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4 space-y-3">
        <Link
          href="/admin/settings"
          onClick={onCloseMobile}
          title="Edit profile & settings"
          className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/[0.06]"
        >
          {profile.avatarUrl ? (
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-light-copper/40 bg-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-light-copper/40 bg-ink font-serif text-base font-semibold text-light-copper">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ivory">
              {profile.fullName}
            </p>
            <p className="truncate text-[11px] text-ivory/55">
              {profile.roleTitle}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-white/12 bg-white/[0.04] text-xs font-semibold text-ivory/80 transition-colors hover:border-light-copper/40 hover:bg-white/10 hover:text-ivory cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5 text-light-copper" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-deep-ink/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <motion.aside
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            exit={{ x: -260 }}
            transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
            className="relative z-10 h-full w-64 shadow-2xl"
          >
            {sidebarContent}
          </motion.aside>
        </div>
      )}
    </>
  );
}
