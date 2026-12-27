"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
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
import { ArrowUpRight, AlertCircle, Plus } from "lucide-react";
import { formatINR, formatINRCompact, formatNumber } from "@/lib/format";
import { TRAFFIC_PRESETS } from "@/config/cloudwise.config";
import { evaluateWorkload } from "@/lib/calculator";
import { HeroMount, Reveal } from "@/components/MotionPrimitives";

function CompareContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("a") || "";
  const initialB = searchParams.get("b") || "";

  const [savedScenarios, setSavedScenarios] = useState([]);
  const [dbError, setDbError] = useState(null);
  const [idA, setIdA] = useState(initialA);
  const [idB, setIdB] = useState(initialB);

  const presetEntries = useMemo(
    () =>
      Object.values(TRAFFIC_PRESETS).map((p) => {
        const result = evaluateWorkload(p);
        return {
          id: `preset:${p.id}`,
          name: p.name,
          isPreset: true,
          serviceModel: result.recommendation.serviceModel,
          deploymentModel: result.recommendation.deploymentModel,
          recommendedMonthlyCost: result.recommendation.recommendedMonthlyCost,
          result,
        };
      }),
    []
  );

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/scenarios?full=true", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          setDbError(data.error || "Cloud DB not configured yet.");
          return;
        }
        setSavedScenarios(data.scenarios || []);
      } catch {
        setDbError("Unable to load saved scenarios.");
      }
    }
    load();
  }, []);

  const allOptions = useMemo(() => [...savedScenarios, ...presetEntries], [savedScenarios, presetEntries]);

  useEffect(() => {
    if (!idA && allOptions.length > 0) setIdA(allOptions[0].id);
    if (!idB && allOptions.length > 1) setIdB(allOptions[1].id);
  }, [allOptions, idA, idB]);

  const scenarioA = allOptions.find((s) => s.id === idA) || allOptions[0];
  const scenarioB = allOptions.find((s) => s.id === idB) || allOptions[1] || allOptions[0];

  const chartData = useMemo(() => {
    if (!scenarioA?.result || !scenarioB?.result) return [];
    const ids = [
      { id: "iaas-small", label: "S (OD)" },
      { id: "iaas-medium", label: "M (OD)" },
      { id: "iaas-large", label: "L (OD)" },
      { id: "iaas-small-reserved", label: "S (Res)" },
      { id: "paas", label: "PaaS" },
      { id: "saas", label: "SaaS" },
      { id: "on-premise", label: "On-Prem" },
    ];
    return ids.map(({ id, label }) => ({
      option: label,
      [scenarioA.name]: scenarioA.result.costComparison.find((r) => r.id === id)?.total ?? 0,
      [scenarioB.name]: scenarioB.result.costComparison.find((r) => r.id === id)?.total ?? 0,
    }));
  }, [scenarioA, scenarioB]);

  const metricRows = useMemo(() => {
    if (!scenarioA?.result || !scenarioB?.result) return [];
    const rA = scenarioA.result;
    const rB = scenarioB.result;
    return [
      {
        label: "Service Model",
        a: `${rA.recommendation.serviceModel} (Rule ${rA.recommendation.serviceRuleId})`,
        b: `${rB.recommendation.serviceModel} (Rule ${rB.recommendation.serviceRuleId})`,
      },
      {
        label: "Deployment Model",
        a: `${rA.recommendation.deploymentModel} (Rule ${rA.recommendation.deploymentRuleId})`,
        b: `${rB.recommendation.deploymentModel} (Rule ${rB.recommendation.deploymentRuleId})`,
      },
      {
        label: "Monthly Cost",
        a: formatINR(rA.recommendation.recommendedMonthlyCost, 2),
        b: formatINR(rB.recommendation.recommendedMonthlyCost, 2),
        highlight: true,
        cheaperSide:
          rA.recommendation.recommendedMonthlyCost < rB.recommendation.recommendedMonthlyCost
            ? "a"
            : rB.recommendation.recommendedMonthlyCost < rA.recommendation.recommendedMonthlyCost
            ? "b"
            : null,
      },
      { label: "Users", a: formatNumber(rA.input.users), b: formatNumber(rB.input.users) },
      {
        label: "Peak / Avg Traffic",
        a: `${rA.summary.peakRps} / ${rA.summary.avgRps} req/s (${rA.summary.peakToAvgRatio}×)`,
        b: `${rB.summary.peakRps} / ${rB.summary.avgRps} req/s (${rB.summary.peakToAvgRatio}×)`,
      },
      {
        label: "Storage / Egress (GB)",
        a: `${formatNumber(rA.input.storageGb)} / ${formatNumber(rA.input.dataOutGb)}`,
        b: `${formatNumber(rB.input.storageGb)} / ${formatNumber(rB.input.dataOutGb)}`,
      },
      {
        label: "OS Control / On Campus",
        a: `${rA.input.osControlNeeded ? "Yes" : "No"} / ${rA.input.dataOnCampus ? "Yes" : "No"}`,
        b: `${rB.input.osControlNeeded ? "Yes" : "No"} / ${rB.input.dataOnCampus ? "Yes" : "No"}`,
      },
      {
        label: "Fixed-Peak Waste",
        a: `${rA.elasticity.overProvisioningWastePct}%`,
        b: `${rB.elasticity.overProvisioningWastePct}%`,
      },
      {
        label: "Elastic Savings / mo",
        a: formatINR(rA.elasticity.monthlySavingsVsFixed, 2),
        b: formatINR(rB.elasticity.monthlySavingsVsFixed, 2),
      },
      {
        label: "SLA Breaches (1h delay)",
        a: `${rA.elasticity.slaBreachCount} hr/day`,
        b: `${rB.elasticity.slaBreachCount} hr/day`,
      },
      {
        label: "Mixed Plan Optimizer",
        a: `${rA.bonuses.mixedPlan.optimal.reservedCount}R + ${rA.bonuses.mixedPlan.optimal.maxOnDemandCount}OD · ${formatINR(rA.bonuses.mixedPlan.optimal.totalMonthly)}`,
        b: `${rB.bonuses.mixedPlan.optimal.reservedCount}R + ${rB.bonuses.mixedPlan.optimal.maxOnDemandCount}OD · ${formatINR(rB.bonuses.mixedPlan.optimal.totalMonthly)}`,
      },
      {
        label: "On-Premise Break-Even",
        a: rA.bonuses.breakEven.breakEvenMonth
          ? `Month ${rA.bonuses.breakEven.breakEvenMonth}`
          : "> 36 Months",
        b: rB.bonuses.breakEven.breakEvenMonth
          ? `Month ${rB.bonuses.breakEven.breakEvenMonth}`
          : "> 36 Months",
      },
    ];
  }, [scenarioA, scenarioB]);

  return (
    <div className="w-full">
      {/* Band 1: Hero */}
      <section className="bg-[#f5f5f7] pt-12 sm:pt-16 pb-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <HeroMount className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
                Side-by-Side Comparison
              </p>
              <h1 className="font-display text-[38px] sm:text-[52px] leading-[1.06] font-semibold tracking-[-0.036em]">
                <span className="text-[#1d1d1f]">Compare models.</span>{" "}
                <span className="text-[#6e6e73]">Find the right fit.</span>
              </h1>
              <p className="text-[16px] text-[#6e6e73]">
                Stack any two saved scenarios or presets across cost, elasticity, and deployment fit.
              </p>
            </div>
            <Link href="/" className="btn-primary self-start sm:self-auto shrink-0">
              <Plus className="w-4 h-4" />
              New Scenario
            </Link>
          </HeroMount>

          {dbError && (
            <div className="surface-card px-4 py-3 text-[12px] text-[#6e6e73] flex items-center gap-2 max-w-3xl">
              <AlertCircle className="w-4 h-4 text-[#b25000] shrink-0" />
              <span>
                {dbError} Built-in presets are loaded below so you can compare right away.
              </span>
            </div>
          )}

          {/* Dual Selectors */}
          <HeroMount delay={0.08} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { label: "Architecture A", color: "#0071e3", val: idA, set: setIdA, item: scenarioA },
              { label: "Architecture B", color: "#248a3d", val: idB, set: setIdB, item: scenarioB },
            ].map((slot) => (
              <div key={slot.label} className="surface-card p-6 space-y-3">
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.06em]"
                  style={{ color: slot.color }}
                >
                  {slot.label}
                </p>
                <select
                  value={slot.val}
                  onChange={(e) => slot.set(e.target.value)}
                  className="field-input w-full px-3.5 py-2.5 text-[14px] font-semibold text-[#1d1d1f]"
                >
                  {savedScenarios.length > 0 && (
                    <optgroup label="Saved Scenarios (Postgres)">
                      {savedScenarios.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {formatINR(s.recommendedMonthlyCost)}/mo
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Presets">
                    {presetEntries.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {formatINR(p.recommendedMonthlyCost)}/mo
                      </option>
                    ))}
                  </optgroup>
                </select>
                {slot.item && (
                  <div className="flex items-end justify-between pt-1">
                    <div>
                      <p className="font-display text-[28px] font-semibold tracking-[-0.03em] text-[#1d1d1f] tabular-nums">
                        {formatINR(slot.item.recommendedMonthlyCost)}
                        <span className="text-[12.5px] font-normal text-[#86868b] ml-1">/mo</span>
                      </p>
                      <p className="text-[12.5px] text-[#6e6e73]">
                        {slot.item.serviceModel} on {slot.item.deploymentModel} Cloud
                      </p>
                    </div>
                    {!slot.item.isPreset && (
                      <Link
                        href={`/scenario/${slot.item.id}`}
                        className="inline-flex items-center gap-0.5 text-[12px] font-medium hover:underline"
                        style={{ color: slot.color }}
                      >
                        Report <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
          </HeroMount>
        </div>
      </section>

      {/* Band 2: White Chart & Spec Matrix */}
      {scenarioA && scenarioB && (
        <section className="bg-white py-14 sm:py-20">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
            <Reveal className="surface-card-soft p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-[22px] font-semibold text-[#1d1d1f]">
                Monthly Cost by Option (₹)
              </h2>
              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 14 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5ea" vertical={false} />
                    <XAxis
                      dataKey="option"
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={44}
                      tick={{ fontSize: 11, fill: "#6e6e73" }}
                      axisLine={{ stroke: "#e5e5ea" }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatINRCompact}
                      tick={{ fontSize: 11, fill: "#86868b" }}
                      axisLine={false}
                      tickLine={false}
                      width={64}
                    />
                    <Tooltip
                      formatter={(val) => formatINR(val, 2)}
                      contentStyle={{
                        fontSize: 12,
                        borderRadius: 16,
                        border: "1px solid rgba(0,0,0,0.08)",
                        boxShadow: "0 12px 32px rgba(0,0,0,0.1)",
                      }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey={scenarioA.name} fill="#0071e3" radius={[6, 6, 0, 0]} />
                    <Bar dataKey={scenarioB.name} fill="#34c759" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="overflow-x-auto">
              <table className="w-full text-[13.5px]">
                <thead className="border-b border-[#d2d2d7] text-[#86868b]">
                  <tr>
                    <th className="text-left py-4 pr-4 font-medium w-1/3">Specification</th>
                    <th className="text-left py-4 px-4 font-semibold text-[#0071e3] w-1/3">
                      {scenarioA.name}
                    </th>
                    <th className="text-left py-4 pl-4 font-semibold text-[#248a3d] w-1/3">
                      {scenarioB.name}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {metricRows.map((row) => (
                    <tr key={row.label} className={row.highlight ? "bg-[#f5f5f7]" : ""}>
                      <td className="py-4 pr-4 text-[#6e6e73] font-medium">{row.label}</td>
                      <td className="py-4 px-4 font-mono text-[12.5px] text-[#1d1d1f]">
                        <span className={row.cheaperSide === "a" ? "font-bold text-[#248a3d]" : ""}>
                          {row.a}
                        </span>
                        {row.cheaperSide === "a" && (
                          <span className="ml-2 font-sans text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#34c759]/15 text-[#248a3d]">
                            Lower
                          </span>
                        )}
                      </td>
                      <td className="py-4 pl-4 font-mono text-[12.5px] text-[#1d1d1f]">
                        <span className={row.cheaperSide === "b" ? "font-bold text-[#248a3d]" : ""}>
                          {row.b}
                        </span>
                        {row.cheaperSide === "b" && (
                          <span className="ml-2 font-sans text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#34c759]/15 text-[#248a3d]">
                            Lower
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
          </div>
        </section>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-[13px] text-[#6e6e73]">
          Loading comparison view…
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
