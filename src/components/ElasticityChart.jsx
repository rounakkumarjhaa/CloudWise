"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { AlertTriangle, CheckCircle2, ChevronDown } from "lucide-react";
import { formatINR } from "@/lib/format";
import { APPLE_SPRING, APPLE_EASE } from "./MotionPrimitives";

const OPTION_TABS = [
  { key: "small", label: "Small · 100" },
  { key: "medium", label: "Medium · 200" },
  { key: "large", label: "Large · 400" },
  { key: "paas", label: "PaaS · 150" },
];

function ElasticityTooltip({ active, payload, label, dark }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  return (
    <div
      className={`backdrop-blur-xl rounded-2xl p-3.5 text-[12px] min-w-[220px] shadow-2xl border ${
        dark
          ? "bg-[#1c1c1e]/95 border-white/15 text-[#f5f5f7]"
          : "bg-white/95 border-black/[0.08] text-[#1d1d1f]"
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="font-semibold font-mono">{label}</span>
        {point?.isSlaBreach ? (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold text-[10.5px] ${
              dark ? "bg-[#ff453a]/20 text-[#ff453a]" : "bg-[#ff3b30]/10 text-[#d70015]"
            }`}
          >
            SLA Breach
          </span>
        ) : (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold text-[10.5px] ${
              dark ? "bg-[#30d158]/20 text-[#30d158]" : "bg-[#34c759]/12 text-[#248a3d]"
            }`}
          >
            Healthy
          </span>
        )}
      </div>
      <div className={`space-y-1.5 ${dark ? "text-[#a1a1a6]" : "text-[#6e6e73]"}`}>
        <div className="flex justify-between gap-4">
          <span>Traffic Load</span>
          <span className={`font-mono font-medium ${dark ? "text-white" : "text-[#1d1d1f]"}`}>
            {point?.rps} req/s
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Instances Needed</span>
          <span className="font-mono font-semibold text-[#2997ff]">{point?.neededInstances}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Active (1h delay)</span>
          <span className="font-mono font-semibold text-[#ff9f0a]">
            {point?.runningInstances}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Fixed Peak</span>
          <span className={`font-mono ${dark ? "text-white/80" : "text-[#1d1d1f]"}`}>
            {point?.fixedPeakInstances}
          </span>
        </div>
        {point?.isSlaBreach && (
          <div
            className={`pt-2 mt-1.5 border-t font-medium text-[11px] ${
              dark
                ? "border-white/10 text-[#ff453a]"
                : "border-[#ff3b30]/15 text-[#d70015]"
            }`}
          >
            Deficit: {point.deficitInstances} instance(s) · ~{point.unservedRps} req/s unserved
          </div>
        )}
      </div>
    </div>
  );
}

export default function ElasticityChart({ elasticity, dark = false }) {
  const [selectedKey, setSelectedKey] = useState(elasticity.defaultKey || "paas");
  const [showFullTable, setShowFullTable] = useState(false);
  const sim = elasticity.byOption?.[selectedKey] || elasticity;

  const chartData = sim.timeline.map((pt) => ({
    ...pt,
    slaBreachMarker: pt.isSlaBreach ? pt.neededInstances : null,
  }));

  const gridStroke = dark ? "rgba(255,255,255,0.09)" : "#e5e5ea";
  const tickColor = dark ? "#8e8e93" : "#86868b";
  const lineNeeded = dark ? "#2997ff" : "#0071e3";
  const areaPeakFill = dark ? "rgba(255,255,255,0.08)" : "#e5e5ea";
  const areaPeakStroke = dark ? "rgba(255,255,255,0.3)" : "#86868b";

  return (
    <div className="space-y-6">
      {/* Segmented Control with Spring Sliding Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex flex-wrap p-1 rounded-full border ${
            dark
              ? "bg-white/[0.08] border-white/[0.1]"
              : "bg-[#f5f5f7] border-black/[0.04]"
          }`}
        >
          {OPTION_TABS.map((tab) => {
            const active = selectedKey === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedKey(tab.key)}
                className={`relative px-3.5 py-1.5 rounded-full text-[11.5px] font-medium transition-colors ${
                  active
                    ? dark
                      ? "text-[#0a0a0c]"
                      : "text-[#1d1d1f]"
                    : dark
                    ? "text-white/65 hover:text-white"
                    : "text-[#6e6e73] hover:text-[#1d1d1f]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={dark ? "elasticity-tab-dark" : "elasticity-tab-light"}
                    transition={APPLE_SPRING}
                    className={`absolute inset-0 rounded-full shadow-sm ${
                      dark ? "bg-white" : "bg-white"
                    }`}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
        <p className={`text-[12px] ${dark ? "text-[#a1a1a6]" : "text-[#6e6e73]"}`}>
          Effective capacity @ 70%:{" "}
          <span className={`font-mono font-semibold ${dark ? "text-white" : "text-[#1d1d1f]"}`}>
            {sim.effectiveCapacityPerInstance} req/s
          </span>{" "}
          per instance
        </p>
      </div>

      {/* KPI Trio */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div
          className={`rounded-[16px] p-5 border ${
            dark
              ? "bg-white/[0.04] border-white/[0.08]"
              : "bg-[#f5f5f7] border-transparent"
          }`}
        >
          <p className={`text-[11px] font-medium uppercase tracking-[0.06em] ${dark ? "text-[#a1a1a6]" : "text-[#6e6e73]"}`}>
            Over-Provisioning Waste
          </p>
          <p className={`mt-2 font-display text-[32px] leading-none font-semibold tabular-nums ${dark ? "text-[#ff9f0a]" : "text-[#b25000]"}`}>
            {sim.overProvisioningWastePct}%
          </p>
          <p className={`text-[12px] mt-2 ${dark ? "text-[#8e8e93]" : "text-[#6e6e73]"}`}>
            {sim.fixedInstanceHoursPerDay - sim.elasticInstanceHoursPerDay} idle inst-hrs/day at peak ({sim.peakInstances})
          </p>
        </div>

        <div
          className={`rounded-[16px] p-5 border ${
            dark
              ? "bg-white/[0.04] border-white/[0.08]"
              : "bg-[#f5f5f7] border-transparent"
          }`}
        >
          <p className={`text-[11px] font-medium uppercase tracking-[0.06em] ${dark ? "text-[#a1a1a6]" : "text-[#6e6e73]"}`}>
            Saved via Elasticity
          </p>
          <p className={`mt-2 font-display text-[32px] leading-none font-semibold tabular-nums ${dark ? "text-[#30d158]" : "text-[#248a3d]"}`}>
            {formatINR(sim.monthlySavingsVsFixed)}
            <span className={`text-[13px] font-normal ml-1 ${dark ? "text-[#8e8e93]" : "text-[#6e6e73]"}`}>/mo</span>
          </p>
          <p className={`text-[12px] mt-2 ${dark ? "text-[#8e8e93]" : "text-[#6e6e73]"}`}>
            Elastic {formatINR(sim.monthlyElasticCompute)} vs Fixed {formatINR(sim.monthlyFixedCompute)}
          </p>
        </div>

        <div
          className={`rounded-[16px] p-5 border ${
            dark
              ? "bg-white/[0.04] border-white/[0.08]"
              : "bg-[#f5f5f7] border-transparent"
          }`}
        >
          <p className={`text-[11px] font-medium uppercase tracking-[0.06em] ${dark ? "text-[#a1a1a6]" : "text-[#6e6e73]"}`}>
            SLA Breaches (1h Delay)
          </p>
          <p
            className={`mt-2 font-display text-[32px] leading-none font-semibold tabular-nums ${
              sim.slaBreachCount > 0
                ? dark
                  ? "text-[#ff453a]"
                  : "text-[#d70015]"
                : dark
                ? "text-[#30d158]"
                : "text-[#248a3d]"
            }`}
          >
            {sim.slaBreachCount}
            <span className={`text-[13px] font-normal ml-1.5 ${dark ? "text-[#8e8e93]" : "text-[#6e6e73]"}`}>
              {sim.slaBreachCount === 1 ? "hour" : "hours"}/day
            </span>
          </p>
          <p className={`text-[12px] mt-2 ${dark ? "text-[#8e8e93]" : "text-[#6e6e73]"}`}>
            {sim.slaBreachCount > 0
              ? "Demand exceeded previous hour's capacity"
              : "Every spike stayed within running capacity"}
          </p>
        </div>
      </div>

      {/* Main Chart */}
      <div className="w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10.5, fill: tickColor }}
              interval={1}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: tickColor }}
              axisLine={false}
              tickLine={false}
              width={34}
            />
            <Tooltip content={<ElasticityTooltip dark={dark} />} />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 12, color: dark ? "#a1a1a6" : "#6e6e73" }}
            />
            <Area
              type="stepAfter"
              dataKey="fixedPeakInstances"
              name="Fixed Peak"
              fill={areaPeakFill}
              stroke={areaPeakStroke}
              strokeDasharray="4 4"
            />
            <Line
              type="stepAfter"
              dataKey="neededInstances"
              name="Instances Needed"
              stroke={lineNeeded}
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="stepAfter"
              dataKey="runningInstances"
              name="Active (1h Delay)"
              stroke="#ff9f0a"
              strokeWidth={2}
              strokeDasharray="3 3"
              dot={false}
            />
            <Bar
              dataKey="slaBreachMarker"
              name="SLA Breach Hour"
              fill={dark ? "#ff453a" : "#ff3b30"}
              fillOpacity={dark ? 0.35 : 0.25}
              barSize={12}
              radius={[4, 4, 0, 0]}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* SLA Breach Table */}
      {sim.slaBreachHours.length > 0 ? (
        <div
          className={`rounded-[16px] border overflow-hidden ${
            dark
              ? "border-[#ff453a]/30 bg-[#ff453a]/[0.06]"
              : "border-[#ff3b30]/20 bg-[#ff3b30]/[0.03]"
          }`}
        >
          <div
            className={`px-5 py-3 border-b flex items-center gap-2 text-[12px] font-semibold ${
              dark
                ? "border-[#ff453a]/20 text-[#ff453a]"
                : "border-[#ff3b30]/15 text-[#d70015]"
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {sim.slaBreachHours.length} SLA Breach Hour{sim.slaBreachHours.length > 1 ? "s" : ""}{" "}
              Caused by 1-Hour Scale-Up Delay
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead
                className={`border-b ${
                  dark ? "text-[#a1a1a6] border-white/[0.08]" : "text-[#6e6e73] border-[#ff3b30]/10"
                }`}
              >
                <tr>
                  <th className="text-left px-5 py-2.5 font-medium">Window</th>
                  <th className="text-right px-4 py-2.5 font-medium">Traffic</th>
                  <th className="text-right px-4 py-2.5 font-medium">Running (Prev)</th>
                  <th className="text-right px-4 py-2.5 font-medium">Required</th>
                  <th className="text-right px-4 py-2.5 font-medium">Deficit</th>
                  <th className="text-right px-5 py-2.5 font-medium">Unserved</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dark ? "divide-white/[0.06]" : "divide-[#ff3b30]/10"}`}>
                {sim.slaBreachHours.map((b) => (
                  <tr key={b.hour}>
                    <td className={`px-5 py-2.5 font-mono font-semibold ${dark ? "text-[#ff453a]" : "text-[#d70015]"}`}>
                      {b.window}
                    </td>
                    <td className={`px-4 py-2.5 text-right font-mono tabular-nums ${dark ? "text-white/85" : ""}`}>
                      {b.rps} req/s
                    </td>
                    <td className={`px-4 py-2.5 text-right font-mono tabular-nums ${dark ? "text-white/85" : ""}`}>
                      {b.previousRunning}
                    </td>
                    <td className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${dark ? "text-white" : "text-[#1d1d1f]"}`}>
                      {b.requiredInstances}
                    </td>
                    <td className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${dark ? "text-[#ff453a]" : "text-[#d70015]"}`}>
                      −{b.deficitInstances}
                    </td>
                    <td className={`px-5 py-2.5 text-right font-mono tabular-nums ${dark ? "text-[#ff453a]" : "text-[#d70015]"}`}>
                      ~{b.unservedRps} req/s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div
          className={`rounded-[16px] px-5 py-3.5 text-[12.5px] flex items-center gap-2 font-medium ${
            dark
              ? "bg-[#30d158]/15 text-[#30d158]"
              : "bg-[#34c759]/[0.08] text-[#248a3d]"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Zero SLA breaches across all 24 hours.
        </div>
      )}

      {/* Collapsible Full 24-Hour Breakdown */}
      <div
        className={`rounded-[16px] border overflow-hidden ${
          dark ? "border-white/[0.1]" : "border-black/[0.06]"
        }`}
      >
        <button
          type="button"
          onClick={() => setShowFullTable((v) => !v)}
          className={`w-full px-5 py-3 text-[12.5px] font-medium flex items-center justify-between transition-colors ${
            dark
              ? "bg-white/[0.05] hover:bg-white/[0.09] text-white"
              : "bg-[#f5f5f7] hover:bg-[#ebebef] text-[#1d1d1f]"
          }`}
        >
          <span>Full 24-Hour Calculation Breakdown (00:00 – 23:00)</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform ${showFullTable ? "rotate-180" : ""} ${
              dark ? "text-white/60" : "text-[#6e6e73]"
            }`}
          />
        </button>
        <AnimatePresence initial={false}>
          {showFullTable && (
            <motion.div
              key="full-24h-table"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: APPLE_EASE }}
              className="overflow-hidden"
            >
              <div
                className={`overflow-x-auto max-h-80 overflow-y-auto border-t ${
                  dark ? "border-white/[0.08] bg-[#111114]" : "border-black/[0.06] bg-white"
                }`}
              >
            <table className="w-full text-[11.5px]">
              <thead
                className={`sticky top-0 border-b ${
                  dark
                    ? "bg-[#111114] text-[#a1a1a6] border-white/[0.08]"
                    : "bg-white text-[#6e6e73] border-black/[0.06]"
                }`}
              >
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Hour</th>
                  <th className="text-right px-2.5 py-2 font-medium">req/s</th>
                  <th className="text-right px-2.5 py-2 font-medium">Needed</th>
                  <th className="text-right px-2.5 py-2 font-medium">Active</th>
                  <th className="text-right px-2.5 py-2 font-medium">Peak</th>
                  <th className="text-right px-2.5 py-2 font-medium">Idle</th>
                  <th className="text-right px-2.5 py-2 font-medium">Cost ₹</th>
                  <th className="text-right px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-black/[0.04]"}`}>
                {sim.timeline.map((row) => (
                  <tr
                    key={row.hour}
                    className={
                      row.isSlaBreach
                        ? dark
                          ? "bg-[#ff453a]/[0.08]"
                          : "bg-[#ff3b30]/[0.04]"
                        : ""
                    }
                  >
                    <td className={`px-4 py-2 font-mono font-medium ${dark ? "text-white" : "text-[#1d1d1f]"}`}>
                      {row.label}
                    </td>
                    <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${dark ? "text-white/80" : ""}`}>
                      {row.rps}
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono font-semibold text-[#2997ff] tabular-nums">
                      {row.neededInstances}
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono text-[#ff9f0a] tabular-nums">
                      {row.runningInstances}
                    </td>
                    <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${dark ? "text-[#8e8e93]" : "text-[#86868b]"}`}>
                      {row.fixedPeakInstances}
                    </td>
                    <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${dark ? "text-[#8e8e93]" : "text-[#86868b]"}`}>
                      {row.overProvisionedInstances}
                    </td>
                    <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${dark ? "text-white/85" : ""}`}>
                      ₹{row.hourlyElasticCost}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {row.isSlaBreach ? (
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                            dark
                              ? "bg-[#ff453a]/20 text-[#ff453a]"
                              : "bg-[#ff3b30]/12 text-[#d70015]"
                          }`}
                        >
                          Breach −{row.deficitInstances}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full font-medium text-[10px] ${
                            dark
                              ? "bg-[#30d158]/20 text-[#30d158]"
                              : "bg-[#34c759]/12 text-[#248a3d]"
                          }`}
                        >
                          Healthy
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
