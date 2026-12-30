import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const requestSchema = z.object({
  scope: z.enum(["admin", "customer"]).default("admin"),
  context: z.string().min(1).max(3000),
});

interface InsightPayload {
  headline: string;
  insights: Array<{ title: string; detail: string; priority: "high" | "medium" | "low" }>;
  source: "gemini" | "fallback";
  error?: string;
}

function buildFallbackInsights(scope: "admin" | "customer"): InsightPayload {
  if (scope === "customer") {
    return {
      headline: "Two classroom staples are approaching reorder threshold before term peak.",
      insights: [
        {
          title: "Reorder A4 Paper & Markers early",
          detail:
            "Double A A4 Paper (3 left) and Whiteboard Markers (2 left) are below your reorder threshold. Consolidate into one WhatsApp order to save on delivery.",
          priority: "high",
        },
        {
          title: "Healthy buffer on pens & exercise books",
          detail:
            "Bic Cristal Pens (9 packs) and 40-Leaf Exercise Books (14 packs) comfortably cover normal weekly usage.",
          priority: "low",
        },
        {
          title: "Sync future receipts automatically",
          detail:
            "Request receipt inventory sync on your next Deskmate order to avoid manual stock-in logging.",
          priority: "medium",
        },
      ],
      source: "fallback",
    };
  }

  return {
    headline: "Gross margin holds at 35.0% — prioritize restocking HP 85A toner and A4 paper.",
    insights: [
      {
        title: "Urgent restock: 4 items below threshold",
        detail:
          "HP 85A Black Toner (2 left) and Whiteboard Markers (3 left) carry high institutional demand. Restocking before week-end protects ₦310k+ in repeat school orders.",
        priority: "high",
      },
      {
        title: "Strong WhatsApp conversion intent",
        detail:
          "318 WhatsApp clicks generated 142 active sales (₦4.82m paid). Follow up on Greensprings School's ₦35k balance due via WhatsApp.",
        priority: "medium",
      },
      {
        title: "Expense discipline supporting positive cash flow",
        detail:
          "Operating expenses (₦442k) represent 9.2% of paid revenue, leaving ₦892k net cash flow even after ₦1.48m in restock spend.",
        priority: "low",
      },
    ],
    source: "fallback",
  };
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      ...buildFallbackInsights(parsed.data.scope),
      error: "AI service is not configured yet.",
    } satisfies InsightPayload);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are Deskmate's concise operations analyst for a premium Nigerian school and office stationery business (currency: Naira ₦).
Analyze this ${parsed.data.scope} dashboard snapshot and respond with ONLY valid JSON matching this shape:
{
  "headline": "One sharp executive summary sentence",
  "insights": [
    { "title": "Short action title", "detail": "1-2 concise sentences with specific numbers", "priority": "high" | "medium" | "low" }
  ]
}
Provide exactly 3 insights. Snapshot:
${parsed.data.context}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text?.trim() ?? "";
    const parsedOutput = JSON.parse(text) as {
      headline: string;
      insights: Array<{ title: string; detail: string; priority: "high" | "medium" | "low" }>;
    };

    return NextResponse.json({
      headline: parsedOutput.headline,
      insights: parsedOutput.insights.slice(0, 3),
      source: "gemini",
    } satisfies InsightPayload);
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Unable to generate live AI insights right now.";
    return NextResponse.json({
      ...buildFallbackInsights(parsed.data.scope),
      error: message,
    } satisfies InsightPayload);
  }
}
