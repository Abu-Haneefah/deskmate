import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const orderItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.number().int().positive(),
  unit: z.string().optional().default("unit"),
  unitPrice: z.number().nonnegative(),
});

const bodySchema = z.object({
  organizationName: z.string().min(1).max(200),
  accountType: z.string().min(1).max(60).default("school"),
  phone: z.string().max(40).optional().default(""),
  deliveryLocation: z.string().max(150).optional().default(""),
  note: z.string().max(500).optional().default(""),
  items: z.array(orderItemSchema).min(1),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please include at least one item and valid quantities." },
      { status: 400 }
    );
  }

  const { organizationName, accountType, phone, deliveryLocation, note, items } =
    parsed.data;
  const orderRef = `ORD-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const totalAmount = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      orderRef,
      totalAmount,
      notified: false,
      error: "Supabase is not configured yet.",
    });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("place_customer_order", {
      p_order_ref: orderRef,
      p_customer_name: organizationName,
      p_customer_type: accountType,
      p_customer_phone: phone || null,
      p_delivery_location: deliveryLocation || null,
      p_items: items,
      p_total_amount: totalAmount,
      p_note: note || null,
    });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          orderRef,
          totalAmount,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      orderRef,
      totalAmount,
      result: data,
      notified: true,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        orderRef,
        totalAmount,
        error: err instanceof Error ? err.message : "Could not place order.",
      },
      { status: 500 }
    );
  }
}
