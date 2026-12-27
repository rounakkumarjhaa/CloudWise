"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { formatINR, formatINRCompact } from "@/lib/format";
import { APPLE_SPRING } from "./MotionPrimitives";

function MixedTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0]?.payload;
  return (
    <div className="bg-white/95 backdrop-blur-xl border border-black/[0.08] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.1)] p-3.5 text-[12px]">
      <p className="font-semibold text-[#1d1d1f] mb-1.5">
        {label} Reserved + up to {pt?.maxOnDemandCount} On-Demand
      </p>
      <div className="space-y-1 text-[#6e6e73]">
        <div className="flex justify-between gap-4">
          <span>Reserved Base</span>
          <span className="font-mono text-[#1d1d1f]">{formatINR(pt?.reservedCompute)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>On-Demand Peak</span>
          <span className="font-mono text-[#1d1d1f]">{formatINR(pt?.onDemandOverflowCompute)}</span>
        </div>
        <div className="flex justify-between gap-4 pt-1.5 mt-1 border-t border-black/[0.07] font-semibold text-[#1d1d1f]">
          <span>Total / Month</span>
          <span className="font-mono">{formatINR(pt?.totalMonthly)}</span>
        </div>
      </div>
    </div>
  );
}

export default function MixedPlanCard({ mixedPlan }) {
  const optimal = mixedPlan.optimal;
  const [sizeKey, setSizeKey] = useState(optimal.sizeKey);
  const selected = mixedPlan.bySize[sizeKey] || mixedPlan.bySize[optimal.sizeKey];

  const chartData = selected.curve.map((pt) => ({
    ...pt,
    label: `${pt.reservedCount}R`,
    isBest: pt.reservedCount === selected.best.reservedCount,
  }));

  return (
    <div className="space-y-5">
      {/* Apple-clean highlight panel */}
      <div className="rounded-2xl bg-[#f5f5f7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#248a3d]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34c759]" />
            Optimal Hybrid Mix
          </span>
          <p className="mt-1 text-[17px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
            {optimal.vmName}: {optimal.reservedCount} Reserved + {optimal.maxOnDemandCount} On-Demand
          </p>
          <p className="text-[11.5px] text-[#6e6e73] mt-0.5">
            Saves <strong className="text-[#248a3d] font-semibold">{formatINR(optimal.savingsVsAllOnDemand)}/mo</strong>{" "}
            vs OD ·{" "}
            <strong className="text-[#248a3d] font-semibold">{formatINR(optimal.savingsVsAllReserved)}/mo</strong>{" "}
            vs Reserved
          </p>
        </div>
        <div className="sm:text-right shrink-0">
          <p className="text-[10.5px] uppercase tracking-[0.04em] text-[#86868b] font-medium">
            Monthly Total
          </p>
          <p className="text-[26px] leading-tight font-bold tracking-[-0.03em] text-[#1d1d1f] tabular-nums">
            {formatINR(optimal.totalMonthly)}
          </p>
        </div>
      </div>

      {/* Segmented VM Size Switcher with Spring Sliding Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-full bg-white border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          {["small", "medium", "large"].map((key) => {
            const active = sizeKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSizeKey(key)}
                className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-medium capitalize transition-colors ${
                  active ? "text-white" : "text-[#6e6e73] hover:text-[#1d1d1f]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mixed-size-pill"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 rounded-full bg-[#1d1d1f] shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {key} · {formatINRCompact(mixedPlan.bySize[key].best.totalMonthly)}
                </span>
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-[#86868b]">
          Best: {selected.best.reservedCount}R of {selected.peakInstances} peak
        </span>
      </div>

      {/* Clean bar curve */}
      <div className="w-full h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e5ea" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10.5, fill: "#86868b" }}
              axisLine={{ stroke: "#e5e5ea" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatINRCompact}
              tick={{ fontSize: 10.5, fill: "#86868b" }}
              axisLine={false}
              tickLine={false}
              width={60}
            />
            <Tooltip content={<MixedTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)", radius: 6 }} />
            <Bar dataKey="totalMonthly" name="Monthly Total" radius={[6, 6, 0, 0]}>
              {chartData.map((entry) => (
                <Cell
                  key={entry.label}
                  fill={entry.isBest ? "#34c759" : "#0071e3"}
                  fillOpacity={entry.isBest ? 1 : 0.72}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
