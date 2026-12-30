import { BRAND } from "@/config/brand";
import { formatNaira } from "./format";

export interface WhatsAppOrderItem {
  name: string;
  packSize: string;
  quantity: number;
  unitPrice: number;
}

export interface WhatsAppOrderPayload {
  items: WhatsAppOrderItem[];
  customerName?: string;
  organization?: string;
  location?: string;
  isQuote?: boolean;
  phoneNumber?: string;
}

export function buildWhatsAppOrderUrl(payload: WhatsAppOrderPayload): string {
  const phone = (payload.phoneNumber ?? BRAND.whatsappNumber).replace(/[^\d]/g, "");
  const header = payload.isQuote
    ? "Hello Deskmate, please send me a quote for the following items:"
    : "Hello Deskmate, I would like to place an order:";

  const lines = payload.items.map(
    (item) =>
      `• ${item.quantity} × ${item.name} (${item.packSize}) — ${formatNaira(
        item.quantity * item.unitPrice
      )}`
  );

  const total = payload.items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );

  const meta: string[] = [];
  if (payload.customerName) meta.push(`Name: ${payload.customerName}`);
  if (payload.organization) meta.push(`Organization: ${payload.organization}`);
  if (payload.location) meta.push(`Delivery area: ${payload.location}`);

  const message = [
    header,
    "",
    ...lines,
    "",
    `Estimated total: ${formatNaira(total)}`,
    ...(meta.length ? ["", ...meta] : []),
  ].join("\n");

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppMessageUrl(
  message: string,
  phoneNumber?: string
): string {
  const phone = (phoneNumber ?? BRAND.whatsappNumber).replace(/[^\d]/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
