"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Eye, MessageCircle, RefreshCw, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "in_transit"
  | "delivered"
  | "cancelled";

interface OrderItem {
  name: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
}

interface AdminOrderRow {
  id: string;
  order_ref: string;
  organization_id: string | null;
  user_id: string | null;
  customer_name: string;
  customer_type: string;
  customer_phone: string | null;
  delivery_location: string | null;
  items: OrderItem[];
  total_amount: number;
  note: string | null;
  status: OrderStatus;
  sale_id: string | null;
  receipt_number: string | null;
  receipt_token: string | null;
  created_at: string;
}

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "in_transit", label: "In transit" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_BADGE: Record<
  OrderStatus,
  "warning" | "ink" | "copper" | "success" | "error"
> = {
  pending: "warning",
  confirmed: "ink",
  processing: "copper",
  in_transit: "copper",
  delivered: "success",
  cancelled: "error",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  in_transit: "In transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function AdminOrdersPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("customer_orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        toast({
          title: "Could not load orders",
          description: error.message,
          variant: "error",
        });
        setOrders([]);
        return;
      }

      setOrders(
        (data ?? []).map((row) => ({
          ...row,
          items: Array.isArray(row.items) ? (row.items as OrderItem[]) : [],
          total_amount: Number(row.total_amount) || 0,
          status: row.status as OrderStatus,
        }))
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadOrders]);

  const filtered = useMemo(() => {
    if (filter === "all") return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const handleStatusChange = async (order: AdminOrderRow, nextStatus: string) => {
    const status = nextStatus as OrderStatus;
    setUpdatingId(order.id);
    try {
      const supabase = createSupabaseBrowserClient();

      // Auto-issue QR receipt when marked Delivered (only once)
      if (status === "delivered" && !order.receipt_token) {
        const year = new Date().getFullYear();
        const receiptNumber = `DM-${year}-${String(Math.floor(1000 + Math.random() * 9000))}`;

        const { data: sale, error: saleError } = await supabase
          .from("sales")
          .insert({
            receipt_number: receiptNumber,
            organization_id: order.organization_id,
            customer_name: order.customer_name,
            customer_phone: order.customer_phone,
            subtotal: order.total_amount,
            discount_amount: 0,
            total_amount: order.total_amount,
            amount_paid: order.total_amount,
            total_cogs: 0,
            status: "active",
            payment_status: "paid",
            note: `Auto-issued on delivery for order ${order.order_ref}`,
          })
          .select("id, receipt_number, receipt_token")
          .single();

        if (saleError || !sale) {
          toast({
            title: "Could not issue receipt",
            description: saleError?.message || "Failed to create sale record.",
            variant: "error",
          });
          return;
        }

        const { error: updateError } = await supabase
          .from("customer_orders")
          .update({
            status,
            sale_id: sale.id,
            receipt_number: sale.receipt_number,
            receipt_token: sale.receipt_token,
          })
          .eq("id", order.id);

        if (updateError) {
          toast({
            title: "Could not update order",
            description: updateError.message,
            variant: "error",
          });
          return;
        }

        // Notify school/customer workspace
        await supabase.from("notifications").insert({
          user_id: order.user_id,
          organization_id: order.organization_id,
          scope: "customer",
          title: `Receipt ${sale.receipt_number} issued for ${order.order_ref}`,
          body: `Your order ${order.order_ref} has been delivered and receipt ${sale.receipt_number} (₦${order.total_amount.toLocaleString("en-NG")}) is ready to view.`,
          link_url: `/receipts/${sale.receipt_token}`,
          is_read: false,
        });

        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status,
                  sale_id: sale.id,
                  receipt_number: sale.receipt_number,
                  receipt_token: sale.receipt_token,
                }
              : o
          )
        );

        toast({
          title: `Delivered · Receipt ${sale.receipt_number} issued`,
          description: `Sent to ${order.customer_name}'s dashboard automatically.`,
          variant: "copper",
        });
        return;
      }

      const { error } = await supabase
        .from("customer_orders")
        .update({ status })
        .eq("id", order.id);

      if (error) {
        toast({
          title: "Could not update status",
          description: error.message,
          variant: "error",
        });
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status } : o))
      );
      toast({
        title: `Order ${order.order_ref} updated`,
        description: `Status changed to ${STATUS_LABEL[status]}.`,
        variant: "copper",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Incoming <span className="italic font-normal text-copper">orders</span>
          </>
        }
        description="Manage orders placed from school, business, and customer dashboards. Update status from Pending to In transit or Delivered."
        actions={
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadOrders()}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-outline-variant bg-surface-lowest px-4 text-xs font-semibold text-ink hover:bg-surface-low disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5 text-copper", loading && "animate-spin")} />
            Refresh
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: `All (${orders.length})` },
          ...STATUS_OPTIONS.map((opt) => ({
            key: opt.value,
            label: `${opt.label} (${orders.filter((o) => o.status === opt.value).length})`,
          })),
        ].map((pill) => (
          <button
            key={pill.key}
            type="button"
            onClick={() => setFilter(pill.key)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              filter === pill.key
                ? "bg-ink text-white"
                : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-outline-variant bg-surface-lowest p-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-20 animate-pulse rounded-xl bg-surface-low" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="No orders yet"
          description="Orders placed from customer or school dashboards will appear here automatically."
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-outline-variant bg-surface-lowest p-5 space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xl font-semibold text-ink tabular-nums">
                      {order.order_ref}
                    </span>
                    <Badge variant={STATUS_BADGE[order.status]}>
                      {STATUS_LABEL[order.status]}
                    </Badge>
                    <Badge variant="neutral">
                      {order.customer_type === "office"
                        ? "Business"
                        : order.customer_type}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-graphite">
                    {order.customer_name}
                    {order.delivery_location ? (
                      <span className="font-normal text-slate">
                        {" "}
                        · {order.delivery_location}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[11px] text-slate">
                    Placed{" "}
                    {new Date(order.created_at).toLocaleString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-[155px]">
                    <Select
                      value={order.status}
                      onChange={(val) => {
                        if (updatingId !== order.id) {
                          void handleStatusChange(order, val);
                        }
                      }}
                      ariaLabel={`Update status for ${order.order_ref}`}
                      options={STATUS_OPTIONS.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                      }))}
                    />
                  </div>
                  <a
                    href={buildWhatsAppMessageUrl(
                      `Hello ${order.customer_name}, update on your Deskmate order ${order.order_ref}: status is now *${STATUS_LABEL[order.status]}*.`,
                      order.customer_phone ?? undefined
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-ink hover:bg-sand"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-copper" />
                    Notify
                  </a>
                </div>
              </div>

              <div className="rounded-xl border border-outline-variant/70 bg-ivory/60 px-4 py-3 text-xs">
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-graphite">
                  {order.items.map((item, idx) => (
                    <span key={`${item.name}-${idx}`}>
                      <strong className="text-ink">{item.quantity}×</strong>{" "}
                      {item.name} ({formatNaira(item.unitPrice)})
                    </span>
                  ))}
                </div>
                {order.note && (
                  <p className="mt-2 border-t border-outline-variant/50 pt-2 text-[11px] italic text-slate">
                    Note: {order.note}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  {order.receipt_token ? (
                    <Link
                      href={`/receipts/${order.receipt_token}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-success/35 bg-success-container px-3 text-[11px] font-semibold text-success hover:opacity-90"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Receipt {order.receipt_number}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : (
                    <span className="text-[11px] text-slate">
                      Mark Delivered to auto-issue QR receipt
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate mr-2">Order total:</span>
                  <span className="font-serif text-2xl font-semibold text-ink tabular-nums">
                    {formatNaira(order.total_amount)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
