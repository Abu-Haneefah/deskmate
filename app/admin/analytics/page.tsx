"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuditRow {
  id: string;
  action: string;
  summary: string;
  created_at: string;
}

export default function AdminAnalyticsPage() {
  const [visitors, setVisitors] = useState(0);
  const [productViews, setProductViews] = useState(0);
  const [addToList, setAddToList] = useState(0);
  const [whatsappClicks, setWhatsappClicks] = useState(0);
  const [deviceData, setDeviceData] = useState<Array<{ device: string; visits: number }>>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    let active = true;
    const id = window.setTimeout(() => {
      const supabase = createSupabaseBrowserClient();
      void Promise.all([
        supabase
          .from("event_logs")
          .select("event_type, device_type, session_id"),
        supabase
          .from("audit_logs")
          .select("id, action, summary, created_at")
          .order("created_at", { ascending: false })
          .limit(20),
      ]).then(([evRes, auditRes]) => {
        if (!active) return;
        const events = evRes.data ?? [];
        const uniqueSessions = new Set(events.map((e) => e.session_id));
        setVisitors(uniqueSessions.size);
        setProductViews(events.filter((e) => e.event_type === "product_view").length);
        setAddToList(events.filter((e) => e.event_type === "add_to_order_list").length);
        setWhatsappClicks(events.filter((e) => e.event_type === "whatsapp_click").length);

        const devMap = new Map<string, number>();
        for (const ev of events) {
          const d = ev.device_type
            ? ev.device_type.charAt(0).toUpperCase() + ev.device_type.slice(1)
            : "Unknown";
          devMap.set(d, (devMap.get(d) ?? 0) + 1);
        }
        setDeviceData(
          Array.from(devMap.entries()).map(([device, visits]) => ({
            device,
            visits,
          }))
        );

        setAuditLogs(auditRes.data ?? []);
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(id);
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Analytics &amp;{" "}
            <span className="italic font-normal text-copper">audit logs</span>
          </>
        }
        description="Live privacy-safe storefront intent metrics and immutable owner audit logs from Supabase."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Storefront visitors" value={visitors} badgeText="Live" badgeVariant="success" caption="Anonymous session IDs" />
        <StatCard label="Product views" value={productViews} badgeText="Tracked" badgeVariant="ink" caption="From event_logs" />
        <StatCard label="Add to order list" value={addToList} badgeText="Intent" badgeVariant="neutral" caption="Storefront list adds" />
        <StatCard label="WhatsApp clicks" value={whatsappClicks} badgeText="Intent" badgeVariant="copper" caption="Confirmed sales tracked separately" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Events by device
          </h2>
          {deviceData.length === 0 ? (
            <div className="mt-4 flex h-[230px] items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-low/40 text-xs text-slate">
              No storefront traffic logged yet.
            </div>
          ) : (
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deviceData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDD6C7" strokeOpacity={0.65} />
                  <XAxis dataKey="device" axisLine={false} tickLine={false} tick={{ fill: "#7B7A8A", fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#7B7A8A", fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="visits" fill="#1C1A4A" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Admin audit log
          </h2>
          {auditLogs.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-outline-variant bg-surface-low/40 px-4 py-10 text-center text-xs text-slate">
              No audit log entries yet.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-outline-variant/60">
              {auditLogs.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between gap-4 py-3.5 text-xs">
                  <div>
                    <p className="font-semibold text-ink">{entry.action}</p>
                    <p className="mt-0.5 text-slate">{entry.summary}</p>
                  </div>
                  <span className="shrink-0 text-slate tabular-nums">
                    {new Date(entry.created_at).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
