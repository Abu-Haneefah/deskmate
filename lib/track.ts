"use client";

import type { EventType } from "@/types/database";

const SESSION_KEY = "deskmate-session-id";

function getAnonymousSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated = crypto.randomUUID();
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return "anon";
  }
}

export interface TrackEventPayload {
  eventType: EventType;
  path?: string;
  productId?: string;
  searchQuery?: string;
  metadata?: Record<string, string | number | boolean>;
}

/**
 * Privacy-safe analytics beacon. Sends no IP address, names, or phone numbers.
 */
export function trackEvent(payload: TrackEventPayload): void {
  if (typeof window === "undefined") return;

  const width = window.innerWidth;
  const deviceType = width < 768 ? "mobile" : width < 1024 ? "tablet" : "desktop";

  const body = JSON.stringify({
    session_id: getAnonymousSessionId(),
    event_type: payload.eventType,
    path: payload.path ?? window.location.pathname,
    product_id: payload.productId,
    search_query: payload.searchQuery,
    metadata: payload.metadata ?? {},
    device_type: deviceType,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
    } else {
      void fetch("/api/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
      });
    }
  } catch {
    // Tracking must never break user interactions
  }
}
