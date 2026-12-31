"use client";

import { Bell, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import {
  estimateDaysLeft,
  suggestedReorderQty,
  useCustomerPortal,
} from "@/features/customer/CustomerPortalProvider";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

export default function CustomerAlertsPage() {
  const { profile, lowItems } = useCustomerPortal();

  const reorderAllUrl = buildWhatsAppOrderUrl({
    organization: profile.organizationName,
    items: lowItems.map((i) => ({
      name: i.name,
      packSize: i.unit,
      quantity: suggestedReorderQty(i),
      unitPrice: i.lastCost,
    })),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Low-stock <span className="italic font-normal text-copper">alerts</span>
          </>
        }
        description="Items at or below your reorder threshold, ordered by estimated runway."
        actions={
          lowItems.length > 0 ? (
            <a
              href={reorderAllUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink"
            >
              <MessageCircle className="h-4 w-4 text-light-copper" />
              Reorder all ({lowItems.length}) on WhatsApp
            </a>
          ) : undefined
        }
      />

      {lowItems.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No low-stock alerts"
          description="Every tracked item is currently above its reorder level."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lowItems.map((item) => {
            const days = estimateDaysLeft(item);
            const qty = suggestedReorderQty(item);
            const url = buildWhatsAppOrderUrl({
              organization: profile.organizationName,
              items: [
                {
                  name: item.name,
                  packSize: item.unit,
                  quantity: qty,
                  unitPrice: item.lastCost,
                },
              ],
            });

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-copper/35 bg-surface-lowest p-5 space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="mt-0.5 text-xs text-slate">{item.location}</p>
                    </div>
                    <Badge variant="copper">~{days} days left</Badge>
                  </div>
                  <p className="mt-3 text-xs text-graphite">
                    <span className="font-semibold text-ink">{item.quantity} {item.unit}</span> remaining
                    (threshold: {item.reorderLevel} {item.unit}). Suggested reorder:{" "}
                    <span className="font-semibold text-copper">
                      {qty} {item.unit}
                    </span>{" "}
                    (~{formatNaira(qty * item.lastCost)}).
                  </p>
                </div>

                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low text-xs font-semibold text-ink hover:bg-sand"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-copper" />
                  Reorder on WhatsApp
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
