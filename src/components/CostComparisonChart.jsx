"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatINR, formatINRCompact } from "@/lib/format";

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const fullName = payload[0]?.payload?.fullName || payload[0]?.payload?.name;
  const total = payload.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  return (
    <div className="bg-white/95 backdrop-blur-xl border border-black/[0.08] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.1)] p-3.5 text-[12px] min-w-[210px]">
      <p className="font-semibold text-[#1d1d1f] tracking-[-0.01em] mb-2">{fullName}</p>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-[#6e6e73]">
              <span
                className="w-2.5 h-2.5 rounded-[4px] inline-block"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-[#1d1d1f] tabular-nums">
              {formatINR(entry.value, 2)}
            </span>
          </div>
        ))}
        <div className="pt-2 mt-1.5 border-t border-black/[0.07] flex items-center justify-between gap-4 font-semibold text-[#1d1d1f]">
          <span>Monthly Total</span>
          <span className="font-mono tabular-nums">{formatINR(total, 2)}</span>
        </div>
      </div>
    </div>
  );
}

const SHORT_LABELS = {
  "iaas-small": "S (OD)",
  "iaas-medium": "M (OD)",
  "iaas-large": "L (OD)",
  "iaas-small-reserved": "S (Res)",
  "iaas-medium-reserved": "M (Res)",
  "iaas-large-reserved": "L (Res)",
  paas: "PaaS",
  saas: "SaaS",
  "on-premise": "On-Prem",
};

export default function CostComparisonChart({ costComparison }) {
  const data = costComparison.map((row) => ({
    id: row.id,
    name: SHORT_LABELS[row.id] || row.name,
    fullName: row.name,
    Compute: row.compute,
    Storage: row.storage,
    "Data Transfer Out": row.dataTransferOut,
  }));

  return (
    <div className="w-full h-80 overflow-x-auto">
      <div className="min-w-[460px] w-full h-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 14, right: 16, left: 8, bottom: 18 }}
            barCategoryGap="24%"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e5ea" vertical={false} />
            <XAxis
              dataKey="name"
              interval={0}
              tick={{ fontSize: 11, fill: "#6e6e73", fontWeight: 500 }}
              axisLine={{ stroke: "#e5e5ea" }}
              tickLine={false}
              angle={-18}
              textAnchor="end"
              height={46}
              tickMargin={6}
            />
            <YAxis
              tickFormatter={formatINRCompact}
              tick={{ fontSize: 11, fill: "#86868b" }}
              axisLine={false}
              tickLine={false}
              width={66}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)", radius: 8 }} />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 12, color: "#6e6e73", paddingTop: 6 }}
            />
            <Bar dataKey="Compute" stackId="a" fill="#0071e3" />
            <Bar dataKey="Storage" stackId="a" fill="#5e5ce6" />
            <Bar dataKey="Data Transfer Out" stackId="a" fill="#30b0c7" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
