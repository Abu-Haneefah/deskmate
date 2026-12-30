"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, LogOut, MessageCircle, Minus, Package } from "lucide-react";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/shared/StatCard";
import { AIInsightsCard } from "@/components/shared/AIInsightsCard";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

interface CustomerStockItem {
  id: string;
  name: string;
  location: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  lastCost: number;
}

const INITIAL_ITEMS: CustomerStockItem[] = [
  { id: "c1", name: "Double A A4 Paper", location: "Admin Office", unit: "ream", quantity: 3, reorderLevel: 5, lastCost: 9500 },
  { id: "c2", name: "Whiteboard Markers", location: "Primary 3", unit: "pack", quantity: 2, reorderLevel: 4, lastCost: 6500 },
  { id: "c3", name: "Bic Cristal Pens", location: "Staff Room", unit: "pack", quantity: 9, reorderLevel: 4, lastCost: 4200 },
  { id: "c4", name: "40-Leaf Exercise Books", location: "Store Room", unit: "pack", quantity: 14, reorderLevel: 6, lastCost: 3600 },
];

export default function CustomerDashboardPage() {
  const { confirm } = useConfirm();
  const [items, setItems] = useState<CustomerStockItem[]>(INITIAL_ITEMS);

  const lowItems = items.filter((i) => i.quantity <= i.reorderLevel);

  const handleLogUsage = async (item: CustomerStockItem) => {
    if (item.quantity <= 0) return;
    const ok = await confirm({
      title: `Log 1 ${item.unit} used?`,
      description: `Deduct 1 ${item.unit} of ${item.name} from ${item.location}.`,
      summary: [
        { label: "Current stock", value: `${item.quantity} ${item.unit}` },
        { label: "After logging", value: `${item.quantity - 1} ${item.unit}` },
      ],
      confirmLabel: "Log usage",
    });

    if (ok) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, quantity: Math.max(0, i.quantity - 1) } : i
        )
      );
    }
  };

  const reorderUrl = buildWhatsAppOrderUrl({
    organization: "Corona Schools, Victoria Island",
    items: lowItems.map((i) => ({
      name: i.name,
      packSize: i.unit,
      quantity: Math.max(2, i.reorderLevel * 2 - i.quantity),
      unitPrice: i.lastCost,
    })),
  });

  return (
    <div className="min-h-screen bg-ivory text-graphite">
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/">
            <DeskmateLogo size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="text-xs font-semibold text-ink hover:text-copper"
            >
              Storefront
            </Link>
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-xs font-semibold text-ink hover:bg-surface-low"
            >
              <LogOut className="h-3.5 w-3.5 text-copper" />
              Sign out
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-copper">Customer Inventory Ledger</p>
            <h1 className="font-serif text-[34px] font-semibold text-ink sm:text-[42px]">
              Corona Schools,{" "}
              <span className="italic font-normal text-copper">VI</span>
            </h1>
          </div>
          {lowItems.length > 0 && (
            <a
              href={reorderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 self-start rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink"
            >
              <MessageCircle className="h-4 w-4 text-light-copper" />
              Reorder {lowItems.length} low items on WhatsApp
            </a>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Tracked items" value={items.length} icon={<Package className="h-3.5 w-3.5" />} />
          <StatCard
            label="Running low"
            value={lowItems.length}
            badgeVariant="copper"
            badgeText={lowItems.length > 0 ? "Needs reorder" : "All stocked"}
            icon={<AlertTriangle className="h-3.5 w-3.5" />}
          />
          <StatCard label="Spending this term" value={412000} prefix="₦" caption="Synced from Deskmate receipts" />
        </div>

        <AIInsightsCard
          scope="customer"
          context={items
            .map(
              (i) =>
                `${i.name} (${i.location}): ${i.quantity} ${i.unit}, reorder at ${i.reorderLevel}, last cost ₦${i.lastCost}`
            )
            .join("; ")}
        />

        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
          <div className="border-b border-outline-variant px-5 py-4">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              My inventory &amp; quick usage
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                  <th className="px-5 py-3">Item</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Log usage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {items.map((item) => {
                  const isLow = item.quantity <= item.reorderLevel;
                  return (
                    <tr key={item.id} className="hover:bg-surface-low/40">
                      <td className="px-5 py-3.5 font-semibold text-ink">{item.name}</td>
                      <td className="px-4 py-3.5 text-slate">{item.location}</td>
                      <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge variant={isLow ? "copper" : "success"}>
                          {isLow ? "Low stock" : "Healthy"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleLogUsage(item)}
                          disabled={item.quantity === 0}
                          className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-outline-variant bg-surface-low px-3 text-[11px] font-semibold text-ink hover:bg-sand disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="h-3 w-3 text-copper" />
                          Use 1
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
