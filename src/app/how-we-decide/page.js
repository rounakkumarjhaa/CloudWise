import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import {
  SYSTEM_PARAMS,
  RATE_CARD,
  DECISION_RULES,
  DECISION_THRESHOLDS,
} from "@/config/cloudwise.config";
import { formatINR } from "@/lib/format";
import { HeroMount, Reveal } from "@/components/MotionPrimitives";

export const metadata = {
  title: "How We Decide — CloudWise Rules Engine",
};

export default function HowWeDecidePage() {
  return (
    <div className="w-full">
      {/* Band 1: Hero */}
      <section className="bg-[#f5f5f7] pt-12 sm:pt-16 pb-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
          <HeroMount className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
                Transparent Rules Engine
              </p>
              <h1 className="font-display text-[38px] sm:text-[52px] leading-[1.06] font-semibold tracking-[-0.036em]">
                <span className="text-[#1d1d1f]">How we decide.</span>{" "}
                <span className="text-[#6e6e73]">Every rule, in plain sight.</span>
              </h1>
              <p className="text-[16px] text-[#6e6e73]">
                No black boxes. Every recommendation evaluates directly from{" "}
                <code className="font-mono text-[13px] bg-black/[0.05] px-2 py-0.5 rounded-md text-[#1d1d1f]">
                  src/config/cloudwise.config.js
                </code>
                .
              </p>
            </div>
            <Link href="/" className="btn-secondary self-start sm:self-auto shrink-0">
              <ChevronLeft className="w-3.5 h-3.5" />
              Back to Advisor
            </Link>
          </HeroMount>
        </div>
      </section>

      {/* Band 2: White — Service & Deployment Rules */}
      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-14">
          <Reveal id="service-rules" className="scroll-mt-16 space-y-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#0071e3]">
                Priority S1 → S4
              </p>
              <h2 className="font-display text-[28px] sm:text-[34px] font-semibold text-[#1d1d1f] mt-1">
                Service Model Rules
              </h2>
              <p className="text-[14px] text-[#6e6e73]">
                First matching rule selects IaaS, PaaS, or SaaS.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead className="text-[#86868b] border-y border-[#d2d2d7]">
                  <tr>
                    <th className="text-left py-3.5 pr-4 font-medium w-16">Rule</th>
                    <th className="text-left py-3.5 px-4 font-medium w-1/3">Condition</th>
                    <th className="text-left py-3.5 px-4 font-medium w-24">Outcome</th>
                    <th className="text-left py-3.5 pl-4 font-medium">Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {DECISION_RULES.serviceModels.map((rule) => (
                    <tr key={rule.id}>
                      <td className="py-4 pr-4 font-mono font-bold text-[#0071e3]">{rule.id}</td>
                      <td className="py-4 px-4 text-[#1d1d1f] font-medium">{rule.condition}</td>
                      <td className="py-4 px-4">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#0071e3]/10 text-[#0071e3] font-semibold text-[11.5px]">
                          {rule.outcome}
                        </span>
                      </td>
                      <td className="py-4 pl-4 text-[#6e6e73] leading-relaxed">{rule.rationale}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>

          <Reveal id="deployment-rules" className="scroll-mt-16 space-y-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5e5ce6]">
                Priority D1 → D4
              </p>
              <h2 className="font-display text-[28px] sm:text-[34px] font-semibold text-[#1d1d1f] mt-1">
                Deployment Model Rules
              </h2>
              <p className="text-[14px] text-[#6e6e73]">
                Residency and consortium governance take priority over default public cloud.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead className="text-[#86868b] border-y border-[#d2d2d7]">
                  <tr>
                    <th className="text-left py-3.5 pr-4 font-medium w-16">Rule</th>
                    <th className="text-left py-3.5 px-4 font-medium w-1/3">Condition</th>
                    <th className="text-left py-3.5 px-4 font-medium w-28">Outcome</th>
                    <th className="text-left py-3.5 pl-4 font-medium">Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {DECISION_RULES.deploymentModels.map((rule) => (
                    <tr key={rule.id}>
                      <td className="py-4 pr-4 font-mono font-bold text-[#5e5ce6]">{rule.id}</td>
                      <td className="py-4 px-4 text-[#1d1d1f] font-medium">{rule.condition}</td>
                      <td className="py-4 px-4">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#5e5ce6]/10 text-[#5e5ce6] font-semibold text-[11.5px]">
                          {rule.outcome}
                        </span>
                      </td>
                      <td className="py-4 pl-4 text-[#6e6e73] leading-relaxed">{rule.rationale}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 3: Obsidian Formula & Rate Card Band */}
      <section id="rate-card" className="bg-[#0a0a0c] text-[#f5f5f7] py-16 sm:py-22 scroll-mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Reveal className="surface-obsidian p-7 space-y-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8e8e93]">
                Core Mathematics
              </p>
              <h2 className="font-display text-[24px] font-semibold text-white mt-1">
                Scaling Formula &amp; Parameters
              </h2>
            </div>
            <div className="rounded-[14px] bg-black border border-white/[0.1] text-[#64d2ff] font-mono text-[12.5px] p-4 leading-relaxed overflow-x-auto">
              Instances(h) = max({SYSTEM_PARAMS.minInstances}, ⌈ rps(h) ÷ (capacity ×{" "}
              {SYSTEM_PARAMS.targetUtilisation.toFixed(2)}) ⌉)
            </div>
            <dl className="divide-y divide-white/[0.08] text-[13px]">
              {[
                ["Target Utilisation", `${SYSTEM_PARAMS.targetUtilisation * 100}% (${SYSTEM_PARAMS.targetUtilisation})`],
                ["Minimum Instances", `${SYSTEM_PARAMS.minInstances}`],
                ["Scale-Up Delay", `${SYSTEM_PARAMS.scaleUpDelayHours} hour`],
                ["Billing Month", `${SYSTEM_PARAMS.daysPerMonth} days (${SYSTEM_PARAMS.hoursPerMonth} hrs)`],
                ["PaaS Premium Tolerance (S3)", `${Math.round((DECISION_THRESHOLDS.paasPremiumTolerance - 1) * 100)}% over best IaaS`],
                ["Hybrid Burst Trigger (D1)", `Ratio ≥ ${DECISION_THRESHOLDS.hybridBurstRatio}× or Peak > ${DECISION_THRESHOLDS.hybridBurstPeakRps} req/s`],
              ].map(([k, v]) => (
                <div key={k} className="py-3 flex justify-between gap-4">
                  <dt className="text-[#a1a1a6]">{k}</dt>
                  <dd className="font-mono font-medium text-white text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal delay={0.08} className="surface-obsidian p-7 space-y-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8e8e93]">
                Simulated Pricing (INR)
              </p>
              <h2 className="font-display text-[24px] font-semibold text-white mt-1">
                ABES Cloud Rate Card
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead className="text-[#8e8e93] border-b border-white/[0.1]">
                  <tr>
                    <th className="text-left py-2.5 font-medium">Option</th>
                    <th className="text-right py-2.5 font-medium">Price</th>
                    <th className="text-right py-2.5 font-medium">Capacity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  <tr>
                    <td className="py-2.5 text-white">IaaS VM Small</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(RATE_CARD.iaas.small.hourlyRate)}/hr</td>
                    <td className="py-2.5 text-right font-mono text-[#a1a1a6]">{RATE_CARD.iaas.small.capacityRps} req/s</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">IaaS VM Medium</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(RATE_CARD.iaas.medium.hourlyRate)}/hr</td>
                    <td className="py-2.5 text-right font-mono text-[#a1a1a6]">{RATE_CARD.iaas.medium.capacityRps} req/s</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">IaaS VM Large</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(RATE_CARD.iaas.large.hourlyRate)}/hr</td>
                    <td className="py-2.5 text-right font-mono text-[#a1a1a6]">{RATE_CARD.iaas.large.capacityRps} req/s</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">Reserved IaaS</td>
                    <td className="py-2.5 text-right font-mono">40% off × 720h</td>
                    <td className="py-2.5 text-right text-[#8e8e93]">Same as OD</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">PaaS App Instance</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(RATE_CARD.paas.hourlyRate)}/hr</td>
                    <td className="py-2.5 text-right font-mono text-[#a1a1a6]">{RATE_CARD.paas.capacityRps} req/s</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">SaaS Subscription</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(RATE_CARD.saas.monthlyPerUser)}/user/mo</td>
                    <td className="py-2.5 text-right text-[#8e8e93]">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">On-Premise (= Large)</td>
                    <td className="py-2.5 text-right font-mono">₹2.4L/36m + ₹3k/mo</td>
                    <td className="py-2.5 text-right font-mono text-[#a1a1a6]">{RATE_CARD.onPremise.capacityRps} req/s</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">Storage</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(RATE_CARD.storage.ratePerGbMonth)}/GB-mo</td>
                    <td className="py-2.5 text-right text-[#8e8e93]">—</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-white">Data Transfer Out</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(RATE_CARD.dataTransferOut.ratePerGb)}/GB</td>
                    <td className="py-2.5 text-right text-[#8e8e93]">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 4: Light Gray — Units 1–3 Syllabus Bento */}
      <section className="bg-[#f5f5f7] py-16 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <Reveal>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
              Syllabus Alignment · Units 1–3 Only
            </p>
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold text-[#1d1d1f] mt-1">
              Cloud Computing Concepts Applied
            </h2>
          </Reveal>

          <Reveal delay={0.06} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              [
                "On-Demand Self-Service",
                "Instant architecture recommendations and REST API estimates with zero manual provisioning.",
              ],
              [
                "Rapid Elasticity",
                "24-hour simulator compares dynamic hourly scale-out/in against fixed peak provisioning and 1h delay lag.",
              ],
              [
                "Measured Service",
                "Pay-as-you-go metering separating Compute instance-hours, Storage GB-month, and Data Transfer Out GB.",
              ],
              [
                "IaaS · PaaS · SaaS",
                "Full OS VM control (IaaS), managed auto-scaling runtime (PaaS), and turnkey per-user software (SaaS).",
              ],
              [
                "Public & Private Cloud",
                "Elastic pay-as-you-go public infrastructure contrasted with dedicated campus-resident private hardware.",
              ],
              [
                "Hybrid & Community",
                "Cloud bursting for campus peaks (Hybrid) and multi-college shared governance (Community).",
              ],
            ].map(([title, desc]) => (
              <div key={title} className="surface-card surface-card-hover p-6 space-y-2">
                <p className="font-display text-[17px] font-semibold text-[#1d1d1f]">{title}</p>
                <p className="text-[13px] text-[#6e6e73] leading-relaxed">{desc}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>
    </div>
  );
}
