import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { BRAND } from "@/config/brand";
import { CATALOG_BUNDLES, CATALOG_PRODUCTS } from "@/lib/catalog";
import { formatNaira } from "@/lib/format";

const bodySchema = z.object({
  message: z.string().min(1).max(600),
});

function buildLocalAnswer(question: string): string {
  const q = question.toLowerCase();

  if (q.includes("deliver") || q.includes("lagos") || q.includes("location") || q.includes("ship")) {
    return `Deskmate operates out of Lagos, Nigeria and delivers across Victoria Island, Lekki, Ikoyi, Ikeja, Yaba, and Surulere. Send your order list on WhatsApp (${BRAND.whatsappDisplay}) to confirm delivery timing and fees.`;
  }
  if (q.includes("whatsapp") || q.includes("order") || q.includes("buy") || q.includes("pay")) {
    return `Ordering is simple: add your items to the Order list, tap "Order on WhatsApp", and your pre-filled list opens in chat with ${BRAND.whatsappDisplay}. There is no online checkout gateway—payment is arranged directly on WhatsApp and you receive a verified QR receipt.`;
  }
  if (q.includes("bundle") || q.includes("starter") || q.includes("term") || q.includes("pack")) {
    const summary = CATALOG_BUNDLES.map((b) => `${b.name} (${formatNaira(b.price)})`).join(", ");
    return `We currently offer curated bundles including: ${summary}. Visit the Bundles page to see everything inside each pack and save compared to buying individually.`;
  }
  if (q.includes("receipt") || q.includes("qr") || q.includes("verify")) {
    return `Every confirmed Deskmate sale receives an auto-numbered DM-YYYY receipt with a scannable QR code for authenticity verification, plus PNG, Print/PDF, and JSON download options.`;
  }
  if (q.includes("bulk") || q.includes("discount") || q.includes("tier") || q.includes("price")) {
    return `Yes! Most stationery items offer bulk price tiers—for example, Double A A4 Paper drops from ₦9,200 to ₦8,600 for 5+ reams, and Bic Cristal Pens discount from 10+ packs. Tap any product to see its live bulk pricing.`;
  }
  if (q.includes("account") || q.includes("track") || q.includes("inventory") || q.includes("school") || q.includes("office")) {
    return `Schools, offices, and individuals can create a free Deskmate account on /register to track their own stationery inventory, log daily usage, get low-stock alerts, and reorder in one tap on WhatsApp.`;
  }

  return `I'm Deskbot! I can help with Deskmate's products, bulk pricing, starter bundles, Lagos delivery areas, WhatsApp ordering (${BRAND.whatsappDisplay}), QR receipts, or creating a free inventory account. What would you like to know?`;
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      reply: buildLocalAnswer(parsed.data.message),
      source: "fallback",
      error: "AI service is not configured yet.",
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const catalogContext = CATALOG_PRODUCTS.map(
      (p) => `${p.name} (${p.brand}): ${p.options.map((o) => `${o.label} at ${formatNaira(o.price)}`).join(", ")}`
    ).join("\n");
    const bundleContext = CATALOG_BUNDLES.map(
      (b) => `${b.name} (${b.bundleType}): ${formatNaira(b.price)} — ${b.description}`
    ).join("\n");

    const systemPrompt = `You are Deskbot, the polite, concise, quietly refined AI assistant for ${BRAND.legalName} — a premium Nigerian school and office stationery business in ${BRAND.location}.
Key facts:
- WhatsApp ordering: ${BRAND.whatsappDisplay} (NO online checkout or payment gateway)
- Delivery areas: Victoria Island, Lekki, Ikoyi, Ikeja, Yaba, Surulere (Lagos)
- Branded receipts: DM-YYYY-XXXX with scannable QR verification, PNG/PDF/JSON downloads
- Free customer accounts at /register let schools, offices, and individuals track inventory, log usage, get low-stock alerts, and reorder on WhatsApp
- Currency: Nigerian Naira (₦)

Products:
${catalogContext}

Bundles:
${bundleContext}

Answer the user's question in 2-4 crisp, helpful sentences. Never invent products or policies not listed above.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `${systemPrompt}\n\nUser question: ${parsed.data.message}`,
    });

    return NextResponse.json({
      reply: response.text?.trim() || buildLocalAnswer(parsed.data.message),
      source: "gemini",
    });
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Unable to reach the AI assistant right now.";
    return NextResponse.json({
      reply: buildLocalAnswer(parsed.data.message),
      source: "fallback",
      error: message,
    });
  }
}
