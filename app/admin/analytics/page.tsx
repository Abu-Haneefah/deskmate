"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { AUDIT_LOG } from "@/lib/demo-data";

const DEVICE_DATA = [
  { device: "Mobile", visits: 1684 },
  { device: "Desktop", visits: 612 },
  { device: "Tablet", visits: 122 },
];

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Analytics &amp;{" "}
            <span className="italic font-normal text-copper">audit logs</span>
          </>
        }
        description="Privacy-safe storefront intent metrics (no IP addresses or personal data) and immutable owner logs."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Storefront visitors" value={2418} badgeText="+18.4%" badgeVariant="success" caption="Anonymous session IDs" />
        <StatCard label="Product views" value={5920} badgeText="+12.1%" badgeVariant="ink" caption="Top: Double A A4 Paper" />
        <StatCard label="Add to order list" value={642} badgeText="10.8%" badgeVariant="neutral" caption="Intent conversion rate" />
        <StatCard label="WhatsApp clicks" value={318} badgeText="Intent" badgeVariant="copper" caption="Confirmed sales tracked separately" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Visitors by device
          </h2>
          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEVICE_DATA} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDD6C7" strokeOpacity={0.65} />
                <XAxis dataKey="device" axisLine={false} tickLine={false} tick={{ fill: "#7B7A8A", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#7B7A8A", fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="visits" fill="#1C1A4A" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Admin audit log
          </h2>
          <div className="mt-4 divide-y divide-outline-variant/60">
            {AUDIT_LOG.map((entry) => (
              <div key={entry.id} className="flex items-start justify-between gap-4 py-3.5 text-xs">
                <div>
                  <p className="font-semibold text-ink">{entry.title}</p>
                  <p className="mt-0.5 text-slate">{entry.detail}</p>
                </div>
                <span className="shrink-0 text-slate tabular-nums">{entry.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
