"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { AIInsightsCard } from "@/components/shared/AIInsightsCard";
import {
  estimateDaysLeft,
  useCustomerPortal,
} from "@/features/customer/CustomerPortalProvider";
import { formatNaira } from "@/lib/format";

const CHART_COLORS = ["#1C1A4A", "#C8744A", "#E39A74", "#7B7A8A", "#2E2B6B"];

export default function CustomerReportsPage() {
  const { items, orders } = useCustomerPortal();

  const stockValueByLocation = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(
        item.location,
        (map.get(item.location) ?? 0) + item.quantity * item.lastCost
      );
    }
    return Array.from(map.entries()).map(([location, value]) => ({
      location,
      value,
    }));
  }, [items]);

  const runwayData = useMemo(
    () =>
      items
        .map((item) => ({
          name: item.name.split(" (")[0].slice(0, 18),
          days: estimateDaysLeft(item),
          isLow: item.quantity <= item.reorderLevel,
        }))
        .sort((a, b) => a.days - b.days),
    [items]
  );

  const spendByOrder = useMemo(
    () =>
      [...orders]
        .reverse()
        .map((o) => ({
          label: o.receiptNumber.replace("DM-2026-", "#"),
          total: o.totalAmount,
        })),
    [orders]
  );

  const totalInventoryValue = items.reduce(
    (sum, i) => sum + i.quantity * i.lastCost,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Supply <span className="italic font-normal text-copper">reports</span>
          </>
        }
        description={`Visual analytics across ${items.length} tracked supplies · Estimated stock on hand: ${formatNaira(totalInventoryValue)}.`}
      />

      <AIInsightsCard
        scope="customer"
        context={items
          .map(
            (i) =>
              `${i.name} (${i.location}): ${i.quantity} ${i.unit}, reorder at ${i.reorderLevel}, ~${estimateDaysLeft(i)} days left, cost ₦${i.lastCost}`
          )
          .join("; ")}
      />

      {items.length === 0 && orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-lowest/70 px-6 py-14 text-center text-sm text-slate">
          No supply or order data yet. Add items in{" "}
          <span className="font-semibold text-ink">My Inventory</span> to populate your runway, location, and spending charts.
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Runway Chart */}
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Estimated runway (days left)
          </h2>
          <p className="text-xs text-slate">
            Copper bars indicate items at or below their reorder level
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={runwayData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#DDD6C7"
                  strokeOpacity={0.65}
                />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#7B7A8A", fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={125}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#20202C", fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${value} days`, "Runway"]}
                />
                <Bar dataKey="days" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  {runwayData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.isLow ? "#C8744A" : "#1C1A4A"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Value by Location */}
        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 xl:col-span-5">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Stock value by location
          </h2>
          <p className="text-xs text-slate">
            Current stationery allocation across your departments
          </p>
          <div className="mt-4 h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockValueByLocation}
                  dataKey="value"
                  nameKey="location"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {stockValueByLocation.map((entry, idx) => (
                    <Cell
                      key={entry.location}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => [
                    formatNaira(Number(value ?? 0)),
                    "Stock value",
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            {stockValueByLocation.map((loc, idx) => (
              <div
                key={loc.location}
                className="flex items-center justify-between gap-2 rounded-lg bg-surface-low/60 px-2.5 py-1.5"
              >
                <span className="inline-flex items-center gap-1.5 truncate text-graphite">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    }}
                  />
                  {loc.location}
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatNaira(loc.value, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Spending History */}
      <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Recent order spend
        </h2>
        <p className="text-xs text-slate">
          Total value per Deskmate receipt synced to your account
        </p>
        <div className="mt-4 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={spendByOrder}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#DDD6C7"
                strokeOpacity={0.65}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#7B7A8A", fontSize: 11 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => formatNaira(v, { compact: true })}
                tick={{ fill: "#7B7A8A", fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: unknown) => [
                  formatNaira(Number(value ?? 0)),
                  "Order total",
                ]}
              />
              <Bar
                dataKey="total"
                fill="#1C1A4A"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
