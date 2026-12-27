"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import { formatINR, formatINRCompact } from "@/lib/format";

function BreakEvenTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 backdrop-blur-xl border border-black/[0.08] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.1)] p-3.5 text-[12px]">
      <p className="font-semibold text-[#1d1d1f] mb-2">
        Month {String(label).replace("M", "")}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-[#6e6e73]">
              <span
                className="w-2.5 h-0.5 rounded-full inline-block"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-[#1d1d1f] tabular-nums">
              {formatINR(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BreakEvenChart({ breakEven }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#f5f5f7] p-3.5">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#6e6e73]">
            Upfront CapEx
          </p>
          <p className="mt-1 text-[20px] font-bold tracking-[-0.025em] text-[#1d1d1f] tabular-nums">
            {formatINR(breakEven.upfrontCapex)}
          </p>
          <p className="text-[11px] text-[#86868b] mt-0.5">
            {breakEven.onPremiseServers} server(s) + {formatINR(breakEven.onPremiseMonthlyRecurring)}
            /mo
          </p>
        </div>

        <div className="rounded-2xl bg-[#0071e3]/[0.07] p-3.5">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#0071e3]">
            vs Cheapest Cloud
          </p>
          <p className="mt-1 text-[20px] font-bold tracking-[-0.025em] text-[#1d1d1f] tabular-nums">
            {breakEven.breakEvenMonth
              ? `Month ${breakEven.breakEvenMonth}`
              : `> ${breakEven.maxMonths} mo`}
          </p>
          <p className="text-[11px] text-[#6e6e73] mt-0.5 leading-snug">
            {breakEven.referenceCloudName.replace(" (On-Demand)", " (OD)").replace(" (Reserved)", " (Res)")}
          </p>
        </div>

        <div className="rounded-2xl bg-[#f5f5f7] p-3.5">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#6e6e73]">
            vs On-Demand / PaaS
          </p>
          <p className="mt-1 text-[15px] font-bold tracking-[-0.02em] text-[#1d1d1f] tabular-nums leading-snug">
            OD:{" "}
            {breakEven.breakEvenMonthVsOnDemand
              ? `M${breakEven.breakEvenMonthVsOnDemand}`
              : `>${breakEven.maxMonths}m`}{" "}
            · PaaS:{" "}
            {breakEven.breakEvenMonthVsPaaS
              ? `M${breakEven.breakEvenMonthVsPaaS}`
              : `>${breakEven.maxMonths}m`}
          </p>
          <p className="text-[11px] text-[#86868b] mt-0.5">
            {breakEven.exactCrossoverMonths
              ? `Exact crossover ~${breakEven.exactCrossoverMonths} mo`
              : "Cloud stays lower"}
          </p>
        </div>
      </div>

      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={breakEven.series} margin={{ top: 10, right: 14, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e5ea" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10.5, fill: "#86868b" }}
              interval={3}
              axisLine={{ stroke: "#e5e5ea" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatINRCompact}
              tick={{ fontSize: 10.5, fill: "#86868b" }}
              axisLine={false}
              tickLine={false}
              width={62}
            />
            <Tooltip content={<BreakEvenTooltip />} />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 11, color: "#6e6e73" }} />
            {breakEven.breakEvenMonth && (
              <ReferenceLine
                x={`M${breakEven.breakEvenMonth}`}
                stroke="#ff3b30"
                strokeDasharray="4 4"
                label={{
                  value: `BE M${breakEven.breakEvenMonth}`,
                  position: "insideTopRight",
                  fill: "#d70015",
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            )}
            <Line
              type="monotone"
              dataKey="onPremise"
              name="On-Premise"
              stroke="#1d1d1f"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="onDemandIaas"
              name="On-Demand IaaS"
              stroke="#0071e3"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="paas"
              name="PaaS"
              stroke="#5e5ce6"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="cheapestCloud"
              name="Cheapest Cloud"
              stroke="#34c759"
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
