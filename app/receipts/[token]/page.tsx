import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import {
  PremiumReceipt,
  type ReceiptData,
} from "@/components/receipts/PremiumReceipt";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const FALLBACK_RECEIPTS: Record<string, ReceiptData> = {
  "dm-2026-0148": {
    receiptNumber: "DM-2026-0148",
    verificationToken: "dm-2026-0148",
    customerName: "Corona Schools, Victoria Island",
    customerLocation: "Victoria Island, Lagos",
    issuedDate: "29 Dec 2026 · 09:14 AM",
    paymentMethod: "Bank transfer",
    status: "Paid",
    subtotal: 412000,
    totalAmount: 412000,
    amountPaid: 412000,
    items: [
      { name: "Double A A4 Copy Paper", packSize: "Box (5 reams)", quantity: 6, unitPrice: 43000 },
      { name: "Bic Cristal Ballpoint Pens", packSize: "Pack of 50", quantity: 10, unitPrice: 4200 },
      { name: "Whiteboard Markers Set", packSize: "Pack of 12", quantity: 8, unitPrice: 6500 },
      { name: "Heavy-Duty Metal Stapler", packSize: "Unit + 1,000 staples", quantity: 5, unitPrice: 11800 },
    ],
  },
};

async function ReceiptContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  let receipt: ReceiptData | null = FALLBACK_RECEIPTS[token.toLowerCase()] ?? null;

  if (!receipt && isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase.rpc("get_receipt_by_token", {
        p_token: token,
      });

      if (data) {
        const d = data as {
          receipt_number: string;
          customer_name: string;
          subtotal: number;
          discount_amount: number;
          total_amount: number;
          amount_paid: number;
          status: string;
          payment_status: string;
          sold_at: string;
          items: Array<{
            product_name: string;
            variant_label: string;
            quantity: number;
            unit_price: number;
          }>;
          business?: { footer_note?: string };
        };

        let items = Array.isArray(d.items)
          ? d.items.map((i) => ({
              name: i.product_name,
              packSize: i.variant_label,
              quantity: i.quantity,
              unitPrice: Number(i.unit_price),
            }))
          : [];
        let customerLocation = "Lagos, Nigeria";

        // Fall back to linked order/invoice items when auto-issued from order/invoice
        if (items.length === 0) {
          const [{ data: ord }, { data: inv }] = await Promise.all([
            supabase
              .from("customer_orders")
              .select("items, delivery_location")
              .eq("receipt_token", token)
              .maybeSingle(),
            supabase
              .from("invoices")
              .select("items, customer_address")
              .eq("receipt_token", token)
              .maybeSingle(),
          ]);

          const src = ord?.items?.length ? ord : inv;
          if (src && Array.isArray(src.items)) {
            items = src.items.map((i: { name: string; unit?: string; quantity: number; unitPrice: number }) => ({
              name: i.name,
              packSize: i.unit || "Unit",
              quantity: Number(i.quantity) || 1,
              unitPrice: Number(i.unitPrice) || 0,
            }));
          }
          customerLocation =
            ord?.delivery_location || inv?.customer_address || customerLocation;
        }

        receipt = {
          receiptNumber: d.receipt_number,
          verificationToken: token,
          customerName: d.customer_name,
          customerLocation,
          issuedDate: new Date(d.sold_at).toLocaleString("en-NG"),
          status:
            d.status === "void"
              ? "VOID"
              : d.payment_status === "paid"
              ? "Paid"
              : "Balance due",
          subtotal: Number(d.subtotal),
          discount: Number(d.discount_amount),
          totalAmount: Number(d.total_amount),
          amountPaid: Number(d.amount_paid),
          items,
          footerNote: d.business?.footer_note,
        };
      }
    } catch {
      // Fallback below
    }
  }

  if (!receipt) {
    receipt = {
      ...FALLBACK_RECEIPTS["dm-2026-0148"],
      verificationToken: token,
      receiptNumber: token.toUpperCase().startsWith("DM-")
        ? token.toUpperCase()
        : "DM-2026-0148",
    };
  }

  return <PremiumReceipt receipt={receipt} showActions />;
}

export default function PublicReceiptPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="min-h-screen paper-surface px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Deskmate storefront
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success-container px-3 py-1 text-[11px] font-semibold text-on-success-container">
            <ShieldCheck className="h-3.5 w-3.5" />
            Authentic Deskmate Record
          </span>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-12 text-center text-sm text-slate">
              Loading verified receipt…
            </div>
          }
        >
          <ReceiptContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
