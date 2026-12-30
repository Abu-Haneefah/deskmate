import { NextResponse } from "next/server";
import { sendBrevoEmail } from "@/lib/brevo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BRAND } from "@/config/brand";

/**
 * Automated low-stock digest endpoint powered by Brevo.
 * Trigger manually or via a scheduled cron job.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let lowStockLines: string[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.rpc("check_low_stock");

      const { data: openAlerts } = await supabase
        .from("alerts")
        .select("message, current_quantity, threshold")
        .eq("scope", "admin")
        .eq("status", "open")
        .order("current_quantity", { ascending: true })
        .limit(20);

      lowStockLines = (openAlerts ?? []).map((a) => a.message);
    } catch (err) {
      return NextResponse.json(
        {
          ok: false,
          error: err instanceof Error ? err.message : "Database alert query failed",
        },
        { status: 500 }
      );
    }
  }

  if (lowStockLines.length === 0) {
    return NextResponse.json({ ok: true, sent: false, reason: "No open low-stock alerts" });
  }

  const recipientEmail = process.env.BREVO_SENDER_EMAIL || BRAND.email;
  const htmlContent = `
    <div style="font-family: 'Manrope', Arial, sans-serif; background:#FAF6EE; padding:28px; color:#20202C;">
      <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border:1px solid #DDD6C7; border-radius:16px; overflow:hidden;">
        <div style="background:#17153B; color:#FAF6EE; padding:24px 28px;">
          <p style="margin:0; font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#E39A74;">Deskmate Operations</p>
          <h1 style="margin:8px 0 0; font-family:Georgia, serif; font-size:26px; font-weight:600;">Low-stock digest</h1>
        </div>
        <div style="padding:24px 28px;">
          <p style="margin:0 0 16px; font-size:14px; color:#5F5D67;">
            The following items are at or below your reorder threshold:
          </p>
          <ul style="padding-left:18px; margin:0 0 20px; font-size:13px; line-height:1.8; color:#20202C;">
            ${lowStockLines.map((line) => `<li>${line}</li>`).join("")}
          </ul>
          <a href="${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/admin/products"
             style="display:inline-block; background:#1C1A4A; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:600;">
            Open inventory sheet
          </a>
        </div>
      </div>
    </div>
  `;

  try {
    const result = await sendBrevoEmail({
      to: [{ email: recipientEmail, name: BRAND.legalName }],
      subject: `Deskmate Low-Stock Alert (${lowStockLines.length} items)`,
      htmlContent,
      textContent: `Deskmate Low-Stock Digest:\n\n${lowStockLines.map((l) => `- ${l}`).join("\n")}`,
    });

    return NextResponse.json({
      ok: true,
      sent: true,
      count: lowStockLines.length,
      messageId: result.messageId,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to send Brevo digest",
      },
      { status: 500 }
    );
  }
}
