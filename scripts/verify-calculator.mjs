import assert from "node:assert/strict";
import {
  calculateInstancesNeeded,
  evaluateWorkload,
  simulateElasticity,
} from "../src/lib/calculator.js";
import {
  SYSTEM_PARAMS,
  RATE_CARD,
  TRAFFIC_PRESETS,
} from "../src/config/cloudwise.config.js";

console.log("=== CloudWise Math Verification Suite ===\n");

// 1. Check System Parameters match PDF Page 1
assert.equal(SYSTEM_PARAMS.targetUtilisation, 0.70, "targetUtilisation must be 0.70");
assert.equal(SYSTEM_PARAMS.minInstances, 1, "minInstances must be 1");
assert.equal(SYSTEM_PARAMS.scaleUpDelayHours, 1, "scaleUpDelayHours must be 1");
assert.equal(SYSTEM_PARAMS.daysPerMonth, 30, "daysPerMonth must be 30");
assert.equal(SYSTEM_PARAMS.hoursPerMonth, 720, "hoursPerMonth must be 720");
console.log("✔ System parameters match PDF specification.");

// 2. Check ABES Cloud Rate Card matches PDF Page 2
assert.equal(RATE_CARD.iaas.small.hourlyRate, 4);
assert.equal(RATE_CARD.iaas.small.capacityRps, 100);
assert.equal(RATE_CARD.iaas.medium.hourlyRate, 8);
assert.equal(RATE_CARD.iaas.medium.capacityRps, 200);
assert.equal(RATE_CARD.iaas.large.hourlyRate, 16);
assert.equal(RATE_CARD.iaas.large.capacityRps, 400);
assert.equal(RATE_CARD.reserved.discountRate, 0.40);
assert.equal(RATE_CARD.reserved.billedHoursPerMonth, 720);
assert.equal(RATE_CARD.paas.hourlyRate, 6);
assert.equal(RATE_CARD.paas.capacityRps, 150);
assert.equal(RATE_CARD.saas.monthlyPerUser, 150);
assert.equal(RATE_CARD.onPremise.oneTimeCapex, 240000);
assert.equal(RATE_CARD.onPremise.amortizationMonths, 36);
assert.equal(RATE_CARD.onPremise.monthlyPowerAndUpkeep, 3000);
assert.equal(RATE_CARD.onPremise.capacityRps, 400);
assert.equal(RATE_CARD.storage.ratePerGbMonth, 2);
assert.equal(RATE_CARD.dataTransferOut.ratePerGb, 5);
console.log("✔ ABES Cloud Rate Card prices & capacities match PDF.");

// 3. Check exact hourly instance formula
// Small effective capacity = 100 * 0.70 = 70 req/s
assert.equal(calculateInstancesNeeded(0, 100), 1, "min 1 instance even at 0 rps");
assert.equal(calculateInstancesNeeded(70, 100), 1, "exact 70 rps -> 1 small");
assert.equal(calculateInstancesNeeded(71, 100), 2, "71 rps -> 2 small");
assert.equal(calculateInstancesNeeded(140, 100), 2, "140 rps -> 2 small");
assert.equal(calculateInstancesNeeded(141, 100), 3, "141 rps -> 3 small");
// Medium effective capacity = 200 * 0.70 = 140 req/s
assert.equal(calculateInstancesNeeded(280, 200), 2, "280 rps -> 2 medium");
assert.equal(calculateInstancesNeeded(281, 200), 3, "281 rps -> 3 medium");
// Large effective capacity = 400 * 0.70 = 280 req/s
assert.equal(calculateInstancesNeeded(280, 400), 1, "280 rps -> 1 large");
assert.equal(calculateInstancesNeeded(560, 400), 2, "560 rps -> 2 large");
// PaaS effective capacity = 150 * 0.70 = 105 req/s
assert.equal(calculateInstancesNeeded(105, 150), 1, "105 rps -> 1 paas");
assert.equal(calculateInstancesNeeded(106, 150), 2, "106 rps -> 2 paas");
console.log("✔ Exact hourly instance formula verified across edge cases.");

// 4. Verify hand-calculated flat workload (100 req/s for all 24h, 100 users, 50GB storage, 20GB out)
const flatCurve = Array(24).fill(100);
const flatResult = evaluateWorkload({
  name: "Flat 100 rps Test",
  users: 100,
  hourlyRps: flatCurve,
  storageGb: 50,
  dataOutGb: 20,
  osControlNeeded: false,
  dataOnCampus: false,
});

const byId = Object.fromEntries(flatResult.costComparison.map((r) => [r.id, r]));
// Storage = 50 * 2 = ₹100; Data Out = 20 * 5 = ₹100
assert.equal(flatResult.lineItems.storage, 100);
assert.equal(flatResult.lineItems.dataTransferOut, 100);

// Small OD: ceil(100/70)=2 inst × 24h × 30d × ₹4 = 1440 × 4 = ₹5,760 compute (+ ₹200 = ₹5,960)
assert.equal(byId["iaas-small"].compute, 5760);
assert.equal(byId["iaas-small"].total, 5960);

// Small Reserved: 2 inst × (4 * 0.6) × 720 = 2 × 2.4 × 720 = ₹3,456 compute (+ ₹200 = ₹3,656)
assert.equal(byId["iaas-small-reserved"].compute, 3456);
assert.equal(byId["iaas-small-reserved"].total, 3656);

// Medium OD: ceil(100/140)=1 inst × 720h × ₹8 = ₹5,760 compute (+ ₹200 = ₹5,960)
assert.equal(byId["iaas-medium"].compute, 5760);
assert.equal(byId["iaas-medium-reserved"].compute, 3456);

// Large OD: ceil(100/280)=1 inst × 720h × ₹16 = ₹11,520 compute
assert.equal(byId["iaas-large"].compute, 11520);
assert.equal(byId["iaas-large-reserved"].compute, 6912);

// PaaS: ceil(100/105)=1 inst × 720h × ₹6 = ₹4,320 compute (+ ₹200 = ₹4,520)
assert.equal(byId["paas"].compute, 4320);
assert.equal(byId["paas"].total, 4520);

// SaaS: 100 × ₹150 = ₹15,000 compute (+ ₹200 = ₹15,200)
assert.equal(byId["saas"].compute, 15000);
assert.equal(byId["saas"].total, 15200);

// On-Premise: 1 server × (240000/36 + 3000) = 9666.67 compute (+ ₹200 = ₹9,866.67)
assert.equal(byId["on-premise"].compute, 9666.67);
assert.equal(byId["on-premise"].total, 9866.67);

// Zero SLA breaches and 0% waste on flat traffic
assert.equal(flatResult.elasticity.byOption.small.slaBreachCount, 0);
assert.equal(flatResult.elasticity.byOption.small.overProvisioningWastePct, 0);

// Mixed Plan Optimizer on flat load should pick 100% Reserved (2 Small or 1 Medium = ₹3,656)
assert.equal(flatResult.bonuses.mixedPlan.optimal.totalMonthly, 3656);
console.log("✔ Hand-calculated 30-day flat workload verified to the paisa.");

// 5. Verify 1-hour scale-up delay SLA breaches on step spike
const spikeCurve = [
  50, 50, 50, 50, 50, 50, 50, 50,
  210, 210, 210, 50, 50, 50, 50, 50,
  50, 50, 50, 50, 50, 50, 50, 50,
];
// Small (eff cap 70): 50 -> 1 inst, 210 -> 3 inst.
// Spike at hour 8 (08:00): needed=3, prev(hour 7)=1 -> SLA breach! Hour 9: prev(hour 8)=3 -> OK!
const spikeSim = simulateElasticity(spikeCurve, 100, 4);
assert.equal(spikeSim.slaBreachCount, 1, "exactly 1 SLA breach hour on single step jump");
assert.equal(spikeSim.slaBreachHours[0].hour, 8, "SLA breach occurs at hour 8");
assert.equal(spikeSim.slaBreachHours[0].previousRunning, 1);
assert.equal(spikeSim.slaBreachHours[0].requiredInstances, 3);
assert.equal(spikeSim.slaBreachHours[0].deficitInstances, 2);
// Instance-hours/day: 21*1 + 3*3 = 30 vs fixed 24*3 = 72 -> waste = (72-30)/72 = 58.33%
assert.equal(spikeSim.elasticInstanceHoursPerDay, 30);
assert.equal(spikeSim.fixedInstanceHoursPerDay, 72);
assert.equal(spikeSim.overProvisioningWastePct, 58.33);
assert.equal(spikeSim.monthlySavingsVsFixed, (72 - 30) * 4 * 30);
console.log("✔ 1-hour scale-up delay & SLA breach detection verified.");

// 6. Verify all 5 built-in presets produce valid recommendations
for (const preset of Object.values(TRAFFIC_PRESETS)) {
  const res = evaluateWorkload(preset);
  assert.ok(["IaaS", "PaaS", "SaaS"].includes(res.recommendation.serviceModel));
  assert.ok(["Public", "Private", "Hybrid", "Community"].includes(res.recommendation.deploymentModel));
  console.log(
    `✔ Preset "${preset.name}" -> ${res.recommendation.serviceModel} / ${res.recommendation.deploymentModel} ` +
    `(₹${res.recommendation.recommendedMonthlyCost.toLocaleString("en-IN")}/mo, ` +
    `Rule ${res.recommendation.serviceRuleId}+${res.recommendation.deploymentRuleId}, ` +
    `Mixed opt: ₹${res.bonuses.mixedPlan.optimal.totalMonthly.toLocaleString("en-IN")}/mo, ` +
    `Break-even vs cheapest: ${res.bonuses.breakEven.breakEvenMonth ?? ">36"} mo)`
  );
}

console.log("\nALL MATH CHECKS PASSED!");
