"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  FileDown,
  BookmarkCheck,
  Terminal,
  Copy,
  Check,
  Download,
  ChevronRight,
} from "lucide-react";
import { formatINR, formatNumber } from "@/lib/format";
import { downloadScenarioPDF } from "@/lib/pdfExport";
import { Reveal, APPLE_EASE } from "./MotionPrimitives";
import CostComparisonChart from "./CostComparisonChart";
import ElasticityChart from "./ElasticityChart";
import BreakEvenChart from "./BreakEvenChart";
import MixedPlanCard from "./MixedPlanCard";

/**
 * Reusable Obsidian Recommendation Card — used both inside the Configurator
 * band on `/` and at the top of `/scenario/[id]`.
 */
export function RecommendationHeroCard({
  result,
  scenarioId = null,
  createdAt = null,
  onSave = null,
  saving = false,
  saveStatus = null,
}) {
  const { input, summary, recommendation, costComparison } = result;
  const tableMax = Math.max(...costComparison.map((r) => r.total), 1);
  const costBarPct = Math.max(
    4,
    Math.min(100, Math.round((recommendation.recommendedMonthlyCost / tableMax) * 100))
  );

  return (
    <div className="rounded-[24px] overflow-hidden shadow-[0_20px_60px_-24px_rgba(0,0,0,0.35)] border border-black/[0.06] bg-white">
      <div className="bg-[#0d0d0f] px-6 sm:px-8 pt-8 pb-7 text-white relative overflow-hidden">
        {/* Very subtle architectural metallic sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.1em] text-white/55">
              <span className="inline-flex items-center gap-1.5 text-[#30d158]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#30d158]" />
                Recommended
              </span>
              <span className="text-white/20">/</span>
              <span>
                Rules {recommendation.serviceRuleId} · {recommendation.deploymentRuleId}
              </span>
            </div>

            <motion.h2
              key={`${recommendation.serviceModel}-${recommendation.deploymentModel}`}
              initial={{ opacity: 0.4, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: APPLE_EASE }}
              className="font-display text-[36px] sm:text-[46px] leading-[1.03] font-semibold tracking-[-0.035em] text-white"
            >
              {recommendation.serviceModel}
              <span className="text-white/35 font-normal mx-2.5">on</span>
              {recommendation.deploymentModel}
            </motion.h2>

            <p className="text-[14px] text-white/65 max-w-lg leading-relaxed">
              {recommendation.recommendedPlan}
            </p>
          </div>

          <div className="sm:text-right shrink-0 space-y-4">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-white/45">
                Estimated Monthly
              </p>
              <motion.p
                key={recommendation.recommendedMonthlyCost}
                initial={{ opacity: 0.45, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: APPLE_EASE }}
                className="mt-1 font-display text-[36px] sm:text-[42px] leading-none font-semibold tracking-[-0.035em] tabular-nums text-white"
              >
                <span className="text-[15px] font-normal text-white/50 mr-1.5">From</span>
                {formatINR(recommendation.recommendedMonthlyCost)}
                <span className="text-[14px] font-normal text-white/45">/mo</span>
              </motion.p>
            </div>

            <div className="no-print flex flex-wrap sm:justify-end gap-2">
              {onSave && (
                <button
                  type="button"
                  onClick={onSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-[12.5px] font-medium transition-colors disabled:opacity-55"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  {saving ? "Saving…" : "Save & Share"}
                </button>
              )}
              <button
                type="button"
                onClick={() => downloadScenarioPDF(result, { scenarioId, createdAt })}
                className="btn-ghost-dark !text-[12.5px] !py-2 !px-4"
              >
                <FileDown className="w-3.5 h-3.5" />
                Export PDF
              </button>
            </div>
          </div>
        </div>

        {/* Cost Efficiency Bar */}
        <div className="mt-7 pt-5 border-t border-white/[0.08] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-white/50">
            <span>EFFICIENCY VS HIGHEST OPTION</span>
            <span className="text-white/85 tabular-nums">
              {formatINR(recommendation.recommendedMonthlyCost)} of {formatINR(tableMax)} (
              {100 - costBarPct}% lower)
            </span>
          </div>
          <div className="h-[5px] w-full rounded-full bg-white/[0.1] overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-500 ease-out"
              style={{ width: `${costBarPct}%` }}
            />
          </div>
        </div>

        {saveStatus && (
          <div
            className={`no-print mt-4 px-4 py-2.5 rounded-xl text-[12px] flex flex-wrap items-center justify-between gap-2 border ${
              saveStatus.type === "error"
                ? "bg-[#ff453a]/15 border-[#ff453a]/35 text-white"
                : "bg-[#30d158]/15 border-[#30d158]/35 text-white"
            }`}
          >
            <span>{saveStatus.message}</span>
            {saveStatus.shareUrl && (
              <Link
                href={saveStatus.shareUrl}
                className="inline-flex items-center gap-1 font-semibold underline hover:text-white/80"
              >
                Open report <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Crisp White Rationale & Snapshot */}
      <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-7 bg-white">
        <div className="md:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[13.5px] font-semibold text-[#1d1d1f]">
                Why {recommendation.serviceModel}
              </span>
              <span className="text-[10.5px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[#1d1d1f]">
                Rule {recommendation.serviceRuleId}
              </span>
            </div>
            <p className="text-[13px] text-[#6e6e73] leading-relaxed">
              {recommendation.serviceReason}
            </p>
          </div>

          <div className="h-px bg-black/[0.06]" />

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[13.5px] font-semibold text-[#1d1d1f]">
                Why {recommendation.deploymentModel} Cloud
              </span>
              <span className="text-[10.5px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[#1d1d1f]">
                Rule {recommendation.deploymentRuleId}
              </span>
            </div>
            <p className="text-[13px] text-[#6e6e73] leading-relaxed">
              {recommendation.deploymentReason}
            </p>
          </div>

          <Link
            href="/how-we-decide"
            className="no-print inline-flex items-center gap-0.5 text-[13px] font-normal text-[#0066cc] hover:underline pt-1"
          >
            Read all decision rules <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="md:col-span-5 rounded-[16px] bg-[#f5f5f7] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-3.5">
            Workload Specs
          </p>
          <dl className="space-y-2.5 text-[12.5px]">
            {recommendation.keyFactors.map((f) => (
              <div key={f.label} className="flex items-center justify-between gap-2">
                <dt className="text-[#6e6e73]">{f.label}</dt>
                <dd className="font-mono font-medium text-[#1d1d1f] text-[12px]">{f.value}</dd>
              </div>
            ))}
            <div className="pt-2.5 border-t border-black/[0.06] flex items-center justify-between">
              <dt className="text-[#6e6e73]">Peak Hour</dt>
              <dd className="font-mono font-medium text-[#1d1d1f] text-[12px]">
                {summary.peakHourLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#6e6e73]">Storage / Egress</dt>
              <dd className="font-mono font-medium text-[#1d1d1f] text-[12px]">
                {formatNumber(input.storageGb)} / {formatNumber(input.dataOutGb)} GB
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-bleed Analytical Bands (Cost Comparison → Dark Elasticity Keynote →
 * Break-Even & Mixed Optimizer → API Inspector).
 */
export function AnalyticsBands({ result }) {
  const [showApiSnippet, setShowApiSnippet] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const { input, summary, costComparison, elasticity, bonuses, cheapestOption } = result;
  const cheapestId = cheapestOption?.id;
  const mixedBest = bonuses?.mixedPlan?.optimal;
  const tableMin = Math.min(
    ...costComparison.map((r) => r.total),
    mixedBest ? mixedBest.totalMonthly : Infinity
  );

  const apiPayloadObj = {
    name: input.name,
    users: input.users,
    hourlyRps: input.hourlyRps,
    storageGb: input.storageGb,
    dataOutGb: input.dataOutGb,
    osControlNeeded: input.osControlNeeded,
    dataOnCampus: input.dataOnCampus,
    sharedCommunity: input.sharedCommunity,
  };
  const apiPayloadJson = JSON.stringify(apiPayloadObj, null, 2);
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const curlCommand = `curl -X POST ${origin}/api/estimate \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(apiPayloadObj)}'`;

  const copyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlCommand);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cloudwise-${(input.name || "report").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* BAND 3 — Light Gray (#F5F5F7): Key Metrics & 30-Day Monthly Cost Comparison */}
      <section id="cost-comparison" className="bg-[#f5f5f7] py-16 sm:py-24 scroll-mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
                01 · Monthly Economics
              </p>
              <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.08] font-semibold tracking-[-0.032em]">
                <span className="text-[#1d1d1f]">Every rupee.</span>{" "}
                <span className="text-[#6e6e73]">Itemized for 30 days.</span>
              </h2>
            </div>
            {cheapestOption && (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium px-3.5 py-1.5 rounded-full bg-white border border-black/[0.06] text-[#1d1d1f] shrink-0 self-start sm:self-auto shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34c759]" />
                Lowest: {cheapestOption.name} · {formatINR(cheapestOption.total)}/mo
              </span>
            )}
          </Reveal>

          {/* 4 Minimalist KPI Cards */}
          <Reveal delay={0.05} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card surface-card-hover px-6 py-5">
              <p className="text-[11.5px] font-medium text-[#6e6e73]">Peak Traffic</p>
              <p className="mt-2 font-display text-[32px] leading-none font-semibold text-[#1d1d1f] tabular-nums">
                {summary.peakRps}
                <span className="text-[13px] font-normal text-[#86868b] ml-1">req/s</span>
              </p>
              <p className="text-[12px] text-[#86868b] mt-2">
                {summary.peakHourLabel} · {summary.peakToAvgRatio}× avg
              </p>
            </div>

            <div className="surface-card surface-card-hover px-6 py-5">
              <p className="text-[11.5px] font-medium text-[#6e6e73]">Elastic Savings</p>
              <p className="mt-2 font-display text-[32px] leading-none font-semibold text-[#248a3d] tabular-nums">
                {formatINR(elasticity.monthlySavingsVsFixed)}
              </p>
              <p className="text-[12px] text-[#86868b] mt-2">
                {elasticity.overProvisioningWastePct}% waste avoided / mo
              </p>
            </div>

            <div className="surface-card surface-card-hover px-6 py-5">
              <p className="text-[11.5px] font-medium text-[#6e6e73]">SLA Breaches</p>
              <p
                className={`mt-2 font-display text-[32px] leading-none font-semibold tabular-nums ${
                  elasticity.slaBreachCount > 0 ? "text-[#d70015]" : "text-[#248a3d]"
                }`}
              >
                {elasticity.slaBreachCount}
                <span className="text-[13px] font-normal text-[#86868b] ml-1">hr/day</span>
              </p>
              <p className="text-[12px] text-[#86868b] mt-2">1h scale-up delay</p>
            </div>

            <div className="surface-card surface-card-hover px-6 py-5">
              <p className="text-[11.5px] font-medium text-[#6e6e73]">On-Prem Break-Even</p>
              <p className="mt-2 font-display text-[32px] leading-none font-semibold text-[#0071e3] tabular-nums">
                {bonuses.breakEven.breakEvenMonth
                  ? `M${bonuses.breakEven.breakEvenMonth}`
                  : "> 36m"}
              </p>
              <p className="text-[12px] text-[#86868b] mt-2 truncate">
                vs {bonuses.breakEven.referenceCloudName.split(" ")[0]} cloud
              </p>
            </div>
          </Reveal>

          {/* Chart & Breakdown Table */}
          <Reveal delay={0.1} className="surface-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-display text-[20px] font-semibold text-[#1d1d1f]">
                Compute, Storage &amp; Data Transfer Out
              </h3>
              <p className="text-[12px] text-[#86868b]">
                Storage ₹2/GB-mo · Egress ₹5/GB · 720 hrs/mo
              </p>
            </div>

            <CostComparisonChart costComparison={costComparison} />

            <div className="overflow-x-auto border-t border-black/[0.06] pt-2">
              <table className="w-full text-[13px]">
                <thead className="text-[#86868b] border-b border-black/[0.06]">
                  <tr>
                    <th className="text-left py-3 pr-4 font-medium">Option</th>
                    <th className="text-right py-3 px-3 font-medium">Compute</th>
                    <th className="text-right py-3 px-3 font-medium">Storage</th>
                    <th className="text-right py-3 px-3 font-medium">Data Out</th>
                    <th className="text-right py-3 px-3 font-medium">Total / Mo</th>
                    <th className="text-right py-3 pl-3 font-medium">vs Lowest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {costComparison.map((row) => {
                    const isLowest = row.id === cheapestId || row.total <= tableMin + 0.01;
                    const deltaPct =
                      tableMin > 0 ? Math.round(((row.total - tableMin) / tableMin) * 100) : 0;
                    return (
                      <tr
                        key={row.id}
                        className={isLowest ? "bg-[#34c759]/[0.05]" : "hover:bg-[#f5f5f7]/60"}
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#1d1d1f]">{row.name}</span>
                            {isLowest && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#34c759]/15 text-[#248a3d] font-semibold">
                                Lowest
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#86868b] mt-0.5">{row.specs}</div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#1d1d1f]">
                          {formatINR(row.compute, 2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#6e6e73]">
                          {formatINR(row.storage, 2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#6e6e73]">
                          {formatINR(row.dataTransferOut, 2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#1d1d1f]">
                          {formatINR(row.total, 2)}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono tabular-nums text-[12px]">
                          {deltaPct <= 0 ? (
                            <span className="text-[#248a3d] font-semibold">Base</span>
                          ) : (
                            <span className="text-[#86868b]">+{deltaPct}%</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {mixedBest && (
                    <tr className="bg-[#0071e3]/[0.05]">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#1d1d1f]">
                            Mixed Plan · {mixedBest.vmName}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0071e3]/15 text-[#0071e3] font-semibold">
                            Optimizer
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6e6e73] mt-0.5">
                          {mixedBest.reservedCount} Reserved + up to {mixedBest.maxOnDemandCount}{" "}
                          On-Demand
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#1d1d1f]">
                        {formatINR(mixedBest.totalCompute, 2)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#6e6e73]">
                        {formatINR(mixedBest.storage, 2)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#6e6e73]">
                        {formatINR(mixedBest.dataTransferOut, 2)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold tabular-nums text-[#0071e3]">
                        {formatINR(mixedBest.totalMonthly, 2)}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-mono text-[12px] font-semibold text-[#248a3d]">
                        {mixedBest.totalMonthly <= tableMin + 0.01
                          ? "Best"
                          : `+${Math.round(((mixedBest.totalMonthly - tableMin) / tableMin) * 100)}%`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      {/* BAND 4 — Cinematic Obsidian Keynote Band (#0A0A0C): 24-Hour Elasticity Simulator */}
      <section
        id="elasticity-simulator"
        className="bg-[#0a0a0c] text-[#f5f5f7] py-16 sm:py-24 scroll-mt-12 relative overflow-hidden"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10 relative">
          <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8e8e93]">
                02 · Rapid Elasticity
              </p>
              <h2 className="font-display text-[32px] sm:text-[46px] leading-[1.06] font-semibold tracking-[-0.035em] text-white">
                Built to scale.{" "}
                <span className="text-[#8e8e93]">Measured to the hour.</span>
              </h2>
              <p className="text-[15px] text-[#a1a1a6] leading-relaxed max-w-xl">
                Compare dynamic hourly autoscaling against fixed peak provisioning — complete with
                the real-world 1-hour scale-up delay and every exact SLA breach window.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-[22px] overflow-hidden border border-white/[0.08] aspect-[16/9] bg-black">
                <img
                  src="/images/compute-dark.jpg"
                  alt="Precision anodized aluminum compute fins symbolizing elastic infrastructure"
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="surface-obsidian p-6 sm:p-8">
            <ElasticityChart elasticity={elasticity} dark />
          </Reveal>
        </div>
      </section>

      {/* BAND 5 — Pure White (#FFFFFF): Break-Even & Mixed Plan Optimizer */}
      <section className="bg-white py-16 sm:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <Reveal className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
              03 · Optimization &amp; Horizon
            </p>
            <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.08] font-semibold tracking-[-0.032em]">
              <span className="text-[#1d1d1f]">Plan ahead.</span>{" "}
              <span className="text-[#6e6e73]">Save more every month.</span>
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Reveal
              delay={0.04}
              id="break-even"
              className="surface-card-soft p-6 sm:p-8 space-y-5 scroll-mt-16"
            >
              <div>
                <h3 className="font-display text-[22px] font-semibold text-[#1d1d1f]">
                  On-Premise vs Cloud Break-Even
                </h3>
                <p className="text-[13px] text-[#6e6e73] mt-0.5">
                  Cumulative 1–36 month cash outlay showing the exact crossover month.
                </p>
              </div>
              <BreakEvenChart breakEven={bonuses.breakEven} />
            </Reveal>

            <Reveal
              delay={0.08}
              id="mixed-optimizer"
              className="surface-card-soft p-6 sm:p-8 space-y-5 scroll-mt-16"
            >
              <div>
                <h3 className="font-display text-[22px] font-semibold text-[#1d1d1f]">
                  Mixed Plan Optimizer
                </h3>
                <p className="text-[13px] text-[#6e6e73] mt-0.5">
                  Automatically finds the cheapest Reserved base + On-Demand peak ratio.
                </p>
              </div>
              <MixedPlanCard mixedPlan={bonuses.mixedPlan} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* BAND 6 — Light Gray (#F5F5F7): API Inspector & Cloud Model Highlights */}
      <section id="api-inspector" className="bg-[#f5f5f7] py-16 sm:py-20 scroll-mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <Reveal className="surface-card overflow-hidden no-print">
            <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#1d1d1f]">
                <Terminal className="w-4 h-4 text-[#6e6e73]" />
                <span>REST API Inspector</span>
                <span className="font-mono text-[11.5px] text-[#86868b]">POST /api/estimate</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadJson}
                  className="btn-secondary !py-1.5 !px-3.5 !text-[12px]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => setShowApiSnippet((v) => !v)}
                  className="btn-dark !py-1.5 !px-3.5 !text-[12px]"
                >
                  {showApiSnippet ? "Hide cURL" : "Show cURL"}
                </button>
              </div>
            </div>
            <AnimatePresence initial={false}>
              {showApiSnippet && (
                <motion.div
                  key="api-curl-drawer"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.26, ease: APPLE_EASE }}
                  className="overflow-hidden"
                >
                  <div className="p-6 space-y-3 bg-[#0d0d0f] text-white border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-white/45">Terminal · cURL</span>
                  <button
                    type="button"
                    onClick={copyCurl}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white transition"
                  >
                    {copiedCurl ? (
                      <>
                        <Check className="w-3 h-3 text-[#30d158]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-[11.5px] font-mono overflow-x-auto text-[#64d2ff] leading-relaxed whitespace-pre-wrap break-all">
                  {curlCommand}
                </pre>
                <details className="text-[11.5px] text-white/60">
                  <summary className="cursor-pointer hover:text-white transition">
                    Inspect formatted request JSON
                  </summary>
                  <pre className="mt-2 font-mono text-[#a1a1a6] overflow-x-auto max-h-48">
                    {apiPayloadJson}
                  </pre>
                </details>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Reveal>

          {/* Clean 3-Card Service Model Overview Band */}
          <Reveal delay={0.05} className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                title: "IaaS",
                subtitle: "Infrastructure as a Service",
                copy: "Full OS-level control with Small, Medium, and Large virtual machines. Ideal for custom runtimes and sustained loads with Reserved discounts.",
                href: "/how-we-decide#service-rules",
              },
              {
                title: "PaaS",
                subtitle: "Platform as a Service",
                copy: "Managed application instances that scale one at a time at 150 req/s capacity — eliminating server patching for small startup teams.",
                href: "/how-we-decide#service-rules",
              },
              {
                title: "SaaS",
                subtitle: "Software as a Service",
                copy: "Turnkey ₹150/user/month licensing with unlimited throughput. Lowest total cost and zero ops burden for steady, compact teams.",
                href: "/how-we-decide#service-rules",
              },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="surface-card surface-card-hover p-6 sm:p-7 flex flex-col justify-between gap-5 group"
              >
                <div className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#86868b]">
                    {item.subtitle}
                  </p>
                  <h3 className="font-display text-[26px] font-semibold text-[#1d1d1f]">
                    {item.title}
                  </h3>
                  <p className="text-[13.5px] text-[#6e6e73] leading-relaxed">{item.copy}</p>
                </div>
                <span className="inline-flex items-center gap-0.5 text-[13px] text-[#0066cc] group-hover:underline">
                  View decision rules <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>
    </>
  );
}

/** Default wrapper used by `/scenario/[id]` */
export default function ResultsDashboard({
  result,
  scenarioId = null,
  createdAt = null,
  onSave = null,
  saving = false,
  saveStatus = null,
}) {
  if (!result) return null;
  return (
    <div>
      <section className="bg-white py-10 sm:py-14 border-b border-black/[0.06]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
          <RecommendationHeroCard
            result={result}
            scenarioId={scenarioId}
            createdAt={createdAt}
            onSave={onSave}
            saving={saving}
            saveStatus={saveStatus}
          />
        </div>
      </section>
      <AnalyticsBands result={result} />
    </div>
  );
}
