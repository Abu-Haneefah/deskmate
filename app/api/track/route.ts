import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const trackSchema = z.object({
  session_id: z.string().min(1).max(120),
  event_type: z.enum([
    "page_view",
    "product_view",
    "whatsapp_click",
    "search",
    "add_to_order_list",
  ]),
  path: z.string().max(300).optional(),
  product_id: z.string().uuid().optional(),
  search_query: z.string().max(200).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  device_type: z.enum(["mobile", "tablet", "desktop"]).optional(),
});

const BOT_PATTERN = /bot|crawler|spider|preview|lighthouse|headless/i;

export async function POST(request: Request) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (BOT_PATTERN.test(userAgent)) {
    return NextResponse.json({ ok: true, ignored: "bot" });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = trackSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed" },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "local" });
  }

  try {
    const supabase = await createSupabaseServerClient();
    await supabase.from("event_logs").insert({
      session_id: parsed.data.session_id,
      event_type: parsed.data.event_type,
      path: parsed.data.path ?? null,
      product_id: parsed.data.product_id ?? null,
      search_query: parsed.data.search_query ?? null,
      metadata: parsed.data.metadata ?? {},
      device_type: parsed.data.device_type ?? null,
    });
    return NextResponse.json({ ok: true, mode: "supabase" });
  } catch {
    // Analytics must never fail loudly for end users
    return NextResponse.json({ ok: true, mode: "fallback" });
  }
}
