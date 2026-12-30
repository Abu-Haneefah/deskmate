"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ADMIN_CASH_DATA } from "@/lib/demo-data";
import { formatNaira } from "@/lib/format";

export interface RevenueChartPoint {
  month: string;
  revenue: number;
  expenses: number;
}

interface RevenueChartProps {
  data?: RevenueChartPoint[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  const chartData = data && data.length > 0 ? data : ADMIN_CASH_DATA;

  return (
    <div className="h-[250px] w-full pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          barGap={6}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#DDD6C7"
            strokeOpacity={0.65}
          />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#7B7A8A", fontSize: 12, fontWeight: 500 }}
            dy={8}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={(val: number) => formatNaira(val, { compact: true })}
            tick={{ fill: "#7B7A8A", fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: "#EDE6D8", fillOpacity: 0.45 }}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #DDD6C7",
              borderRadius: "12px",
              boxShadow: "0 12px 30px -16px rgba(23,21,59,0.22)",
              fontSize: "12px",
              color: "#20202C",
            }}
            formatter={(value: unknown, name: unknown) => [
              formatNaira(Number(value ?? 0)),
              name === "revenue" ? "Revenue (paid)" : "Inventory & OpEx",
            ]}
          />
          <Bar
            dataKey="revenue"
            fill="#1C1A4A"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
            animationDuration={750}
          />
          <Bar
            dataKey="expenses"
            fill="#C8744A"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
            animationDuration={900}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
