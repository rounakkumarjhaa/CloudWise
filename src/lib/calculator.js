/**
 * CloudWise Core Calculation Engine
 * Strictly driven by src/config/cloudwise.config.js — zero magic numbers.
 */
import {
  SYSTEM_PARAMS,
  RATE_CARD,
  DECISION_THRESHOLDS,
  DECISION_RULES,
} from "../config/cloudwise.config.js";

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Exact PDF Section 2 Formula:
 *   Instances needed(h) = max(minInstances, ceil(req_per_sec(h) / (instance_capacity * targetUtilisation)))
 */
export function calculateInstancesNeeded(rps, instanceCapacityRps, params = SYSTEM_PARAMS) {
  const safeRps = Math.max(0, Number(rps) || 0);
  const effectiveCapacity = instanceCapacityRps * params.targetUtilisation;
  if (effectiveCapacity <= 0) {
    throw new Error("Effective instance capacity must be positive.");
  }
  return Math.max(params.minInstances, Math.ceil(safeRps / effectiveCapacity));
}

/**
 * Format hour index (0..23) as "HH:00"
 */
export function formatHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

/**
 * Build 24-hour Elasticity Simulation for a given hourly RPS curve and instance type.
 */
export function simulateElasticity(hourlyRps, capacityRps, hourlyRate, params = SYSTEM_PARAMS) {
  const delay = Math.max(0, Math.floor(params.scaleUpDelayHours));
  const needed = hourlyRps.map((rps) => calculateInstancesNeeded(rps, capacityRps, params));
  const peakInstances = Math.max(...needed);
  const effectiveCapacityPerInstance = capacityRps * params.targetUtilisation;

  const timeline = hourlyRps.map((rps, hour) => {
    const reqInstances = needed[hour];

    // Look back `delay` hours cyclically across a repeating 24-hour traffic cycle.
    // A scale-up request made at hour h only serves traffic starting at hour h + delay.
    // Scale-down happens immediately, so running instances equal min(reqInstances, prevNeeded)
    // whenever demand spikes above what was running previously.
    const prevHour = (hour - delay + 24 * Math.ceil(delay / 24 + 1)) % 24;
    const prevInstances = delay === 0 ? reqInstances : needed[prevHour];
    const runningInstances = delay === 0 ? reqInstances : Math.min(reqInstances, prevInstances);
    const isSlaBreach = runningInstances < reqInstances;
    const deficitInstances = isSlaBreach ? reqInstances - runningInstances : 0;
    const servedCapacityRps = round2(runningInstances * effectiveCapacityPerInstance);
    const unservedRps = isSlaBreach ? round2(Math.max(0, rps - servedCapacityRps)) : 0;

    return {
      hour,
      label: formatHour(hour),
      rps: round2(rps),
      neededInstances: reqInstances,
      runningInstances,
      fixedPeakInstances: peakInstances,
      overProvisionedInstances: peakInstances - reqInstances,
      isSlaBreach,
      deficitInstances,
      servedCapacityRps,
      unservedRps,
      hourlyElasticCost: round2(reqInstances * hourlyRate),
      hourlyFixedCost: round2(peakInstances * hourlyRate),
    };
  });

  const elasticInstanceHoursPerDay = needed.reduce((acc, n) => acc + n, 0);
  const fixedInstanceHoursPerDay = peakInstances * 24;
  const overProvisionedInstanceHoursPerDay = fixedInstanceHoursPerDay - elasticInstanceHoursPerDay;
  const overProvisioningWastePct =
    fixedInstanceHoursPerDay > 0
      ? round2((overProvisionedInstanceHoursPerDay / fixedInstanceHoursPerDay) * 100)
      : 0;

  const dailyElasticCompute = elasticInstanceHoursPerDay * hourlyRate;
  const dailyFixedCompute = fixedInstanceHoursPerDay * hourlyRate;
  const monthlyElasticCompute = round2(dailyElasticCompute * params.daysPerMonth);
  const monthlyFixedCompute = round2(dailyFixedCompute * params.daysPerMonth);
  const monthlySavingsVsFixed = round2(monthlyFixedCompute - monthlyElasticCompute);

  const slaBreachHours = timeline
    .filter((pt) => pt.isSlaBreach)
    .map((pt) => ({
      hour: pt.hour,
      label: pt.label,
      window: `${formatHour(pt.hour)}–${formatHour((pt.hour + 1) % 24)}`,
      rps: pt.rps,
      previousRunning: pt.runningInstances,
      requiredInstances: pt.neededInstances,
      deficitInstances: pt.deficitInstances,
      unservedRps: pt.unservedRps,
    }));

  return {
    capacityRps,
    effectiveCapacityPerInstance: round2(effectiveCapacityPerInstance),
    hourlyRate,
    peakInstances,
    minInstancesUsed: Math.min(...needed),
    elasticInstanceHoursPerDay,
    fixedInstanceHoursPerDay,
    elasticInstanceHoursPerMonth: elasticInstanceHoursPerDay * params.daysPerMonth,
    fixedInstanceHoursPerMonth: fixedInstanceHoursPerDay * params.daysPerMonth,
    overProvisioningWastePct,
    dailyElasticCompute: round2(dailyElasticCompute),
    dailyFixedCompute: round2(dailyFixedCompute),
    monthlyElasticCompute,
    monthlyFixedCompute,
    monthlySavingsVsFixed,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
    timeline,
  };
}

/**
 * Bonus Feature: Mixed Plan Optimizer
 * Finds the globally cheapest hybrid combination of Reserved IaaS (steady base load)
 * + On-Demand IaaS (traffic peaks) across Small, Medium, and Large VM sizes.
 */
export function computeMixedPlanOptimizer(
  hourlyRps,
  storageCost,
  dataOutCost,
  params = SYSTEM_PARAMS,
  rates = RATE_CARD
) {
  const sizes = ["small", "medium", "large"];
  const candidatesBySize = {};
  let bestOverall = null;

  for (const sizeKey of sizes) {
    const vm = rates.iaas[sizeKey];
    const needed = hourlyRps.map((rps) => calculateInstancesNeeded(rps, vm.capacityRps, params));
    const peakInstances = Math.max(...needed);
    const reservedHourlyRate = vm.hourlyRate * (1 - rates.reserved.discountRate);
    const allOnDemandCompute = round2(
      needed.reduce((sum, n) => sum + n, 0) * vm.hourlyRate * params.daysPerMonth
    );
    const allReservedCompute = round2(
      peakInstances * reservedHourlyRate * rates.reserved.billedHoursPerMonth
    );

    const curve = [];
    let bestForSize = null;

    for (let r = 0; r <= peakInstances; r++) {
      const reservedCompute = round2(r * reservedHourlyRate * rates.reserved.billedHoursPerMonth);
      const overflowDailyHours = needed.reduce((sum, n) => sum + Math.max(0, n - r), 0);
      const onDemandOverflowCompute = round2(
        overflowDailyHours * vm.hourlyRate * params.daysPerMonth
      );
      const totalCompute = round2(reservedCompute + onDemandOverflowCompute);
      const totalMonthly = round2(totalCompute + storageCost + dataOutCost);

      const point = {
        reservedCount: r,
        maxOnDemandCount: Math.max(0, peakInstances - r),
        overflowInstanceHoursPerMonth: overflowDailyHours * params.daysPerMonth,
        reservedCompute,
        onDemandOverflowCompute,
        totalCompute,
        storage: round2(storageCost),
        dataTransferOut: round2(dataOutCost),
        totalMonthly,
      };
      curve.push(point);

      if (!bestForSize || point.totalMonthly < bestForSize.totalMonthly) {
        bestForSize = {
          sizeKey,
          vmName: vm.name,
          specs: vm.specs,
          capacityRps: vm.capacityRps,
          hourlyRate: vm.hourlyRate,
          reservedHourlyRate: round2(reservedHourlyRate),
          ...point,
          allOnDemandTotal: round2(allOnDemandCompute + storageCost + dataOutCost),
          allReservedTotal: round2(allReservedCompute + storageCost + dataOutCost),
          savingsVsAllOnDemand: round2(allOnDemandCompute - totalCompute),
          savingsVsAllReserved: round2(allReservedCompute - totalCompute),
        };
      }
    }

    candidatesBySize[sizeKey] = {
      vmName: vm.name,
      peakInstances,
      best: bestForSize,
      curve,
    };

    if (!bestOverall || bestForSize.totalMonthly < bestOverall.totalMonthly) {
      bestOverall = bestForSize;
    }
  }

  return {
    optimal: bestOverall,
    bySize: candidatesBySize,
  };
}

/**
 * Bonus Feature: On-Premise vs Cloud Break-Even Analysis (1–36 months)
 * Plots cumulative cash outlay so the exact crossover month is exact and transparent.
 */
export function computeBreakEvenAnalysis(
  onPremiseServers,
  storageCost,
  dataOutCost,
  referenceOptions,
  params = SYSTEM_PARAMS,
  rates = RATE_CARD
) {
  const maxMonths = params.breakEvenMaxMonths;
  const upfrontCapex = round2(onPremiseServers * rates.onPremise.oneTimeCapex);
  const onPremiseMonthlyRecurring = round2(
    onPremiseServers * rates.onPremise.monthlyPowerAndUpkeep + storageCost + dataOutCost
  );

  // Pick cheapest cloud option (excluding On-Premise) for the headline crossover month
  const cheapestCloud = [...referenceOptions]
    .filter((o) => o.category !== "on-premise")
    .sort((a, b) => a.total - b.total)[0];

  const findMonthlyById = (id) => referenceOptions.find((o) => o.id === id)?.total ?? 0;

  const paasMonthly = findMonthlyById("paas");
  const iaasOnDemandBest = [...referenceOptions]
    .filter((o) => o.category === "iaas-on-demand")
    .sort((a, b) => a.total - b.total)[0];
  const iaasReservedBest = [...referenceOptions]
    .filter((o) => o.category === "iaas-reserved")
    .sort((a, b) => a.total - b.total)[0];

  let breakEvenMonth = null;
  let breakEvenMonthVsOnDemand = null;
  let breakEvenMonthVsPaaS = null;

  const series = [];
  for (let month = 1; month <= maxMonths; month++) {
    const onPremiseCumulative = round2(upfrontCapex + month * onPremiseMonthlyRecurring);
    const cheapestCloudCumulative = round2(month * cheapestCloud.total);
    const paasCumulative = round2(month * paasMonthly);
    const onDemandCumulative = round2(month * (iaasOnDemandBest?.total ?? 0));
    const reservedCumulative = round2(month * (iaasReservedBest?.total ?? 0));

    if (breakEvenMonth === null && onPremiseCumulative <= cheapestCloudCumulative) {
      breakEvenMonth = month;
    }
    if (breakEvenMonthVsOnDemand === null && onPremiseCumulative <= onDemandCumulative) {
      breakEvenMonthVsOnDemand = month;
    }
    if (breakEvenMonthVsPaaS === null && onPremiseCumulative <= paasCumulative) {
      breakEvenMonthVsPaaS = month;
    }

    series.push({
      month,
      label: `M${month}`,
      onPremise: onPremiseCumulative,
      cheapestCloud: cheapestCloudCumulative,
      paas: paasCumulative,
      onDemandIaas: onDemandCumulative,
      reservedIaas: reservedCumulative,
    });
  }

  // Exact continuous crossover month (theoretical, can exceed 36 months)
  const monthlyGapVsCheapest = cheapestCloud.total - onPremiseMonthlyRecurring;
  const exactCrossoverMonths =
    monthlyGapVsCheapest > 0 ? round2(upfrontCapex / monthlyGapVsCheapest) : null;

  return {
    maxMonths,
    onPremiseServers,
    upfrontCapex,
    onPremiseMonthlyRecurring,
    referenceCloudName: cheapestCloud.name,
    referenceCloudMonthly: cheapestCloud.total,
    referenceIaasOnDemandName: iaasOnDemandBest?.name ?? "IaaS On-Demand",
    referenceIaasOnDemandMonthly: iaasOnDemandBest?.total ?? 0,
    paasMonthly,
    breakEvenMonth, // null if On-Premise never beats cheapest cloud within 36 months
    breakEvenMonthVsOnDemand,
    breakEvenMonthVsPaaS,
    exactCrossoverMonths,
    series,
  };
}

/**
 * Recommendation Engine — implements DECISION_RULES from cloudwise.config.js strictly.
 */
export function generateRecommendation({
  input,
  summary,
  costComparison,
  mixedPlan,
  thresholds = DECISION_THRESHOLDS,
}) {
  const { users, osControlNeeded, dataOnCampus, sharedCommunity = false } = input;
  const { peakRps, peakToAvgRatio } = summary;

  const findCost = (id) => costComparison.find((c) => c.id === id);
  const paasOption = findCost("paas");
  const saasOption = findCost("saas");
  const iaasCandidates = [
    ...costComparison.filter(
      (c) => c.category === "iaas-on-demand" || c.category === "iaas-reserved"
    ),
  ];
  const bestStandardIaas = [...iaasCandidates].sort((a, b) => a.total - b.total)[0];
  const bestIaasMonthly = Math.min(bestStandardIaas.total, mixedPlan.optimal.totalMonthly);
  const bestIaasLabel =
    mixedPlan.optimal.totalMonthly < bestStandardIaas.total
      ? `Mixed ${mixedPlan.optimal.vmName} (${mixedPlan.optimal.reservedCount} Reserved + up to ${mixedPlan.optimal.maxOnDemandCount} On-Demand)`
      : bestStandardIaas.name;

  // --- Deployment Model (Rules D1–D4) ---
  let deploymentModel = "Public";
  let deploymentRuleId = "D4";
  let deploymentReason = "";

  const isBurstyForHybrid =
    peakToAvgRatio >= thresholds.hybridBurstRatio || peakRps > thresholds.hybridBurstPeakRps;

  if (dataOnCampus && isBurstyForHybrid) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "D1";
    deploymentReason = `Campus data residency is required and traffic is bursty (peak ${peakRps} req/s, peak-to-average ratio ${peakToAvgRatio}× ≥ ${thresholds.hybridBurstRatio}× or > ${thresholds.hybridBurstPeakRps} req/s). Keep sensitive data on private campus servers while bursting elastic spikes to public cloud.`;
  } else if (dataOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "D2";
    deploymentReason = `Data must stay on campus and traffic is relatively steady (peak ${peakRps} req/s, ratio ${peakToAvgRatio}×), making dedicated private/on-campus infrastructure the right fit.`;
  } else if (sharedCommunity) {
    deploymentModel = "Community";
    deploymentRuleId = "D3";
    deploymentReason = `No campus-only lock-in is set, and the workload is shared across partner institutions with common compliance needs — a Community Cloud pools governance and cost.`;
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "D4";
    deploymentReason = `No campus data residency restriction applies and the workload is not a shared consortium platform. Public Cloud delivers on-demand self-service, rapid elasticity, measured billing, and zero upfront capex.`;
  }

  // --- Service Model (Rules S1–S4) ---
  let serviceModel = "PaaS";
  let serviceRuleId = "S3";
  let serviceReason = "";
  let recommendedPlan = paasOption.name;
  let recommendedMonthlyCost = paasOption.total;

  if (osControlNeeded) {
    serviceModel = "IaaS";
    serviceRuleId = "S1";
    recommendedPlan = bestIaasLabel;
    recommendedMonthlyCost = bestIaasMonthly;
    serviceReason = `OS-level control is explicitly required, which rules out PaaS and SaaS. Among IaaS choices, ${bestIaasLabel} is lowest at ₹${bestIaasMonthly.toLocaleString("en-IN")}/month.`;
  } else if (
    !dataOnCampus &&
    saasOption.total < paasOption.total &&
    saasOption.total < bestIaasMonthly &&
    peakToAvgRatio < thresholds.saasMaxBurstRatio
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "S2";
    recommendedPlan = saasOption.name;
    recommendedMonthlyCost = saasOption.total;
    serviceReason = `With no OS-level customization or campus residency requirement and steady traffic (${peakToAvgRatio}× < ${thresholds.saasMaxBurstRatio}×), SaaS for ${users.toLocaleString("en-IN")} users is cheapest at ₹${saasOption.total.toLocaleString("en-IN")}/month (cheaper than PaaS ₹${paasOption.total.toLocaleString("en-IN")} and ${bestIaasLabel} ₹${bestIaasMonthly.toLocaleString("en-IN")}) with zero operational overhead.`;
  } else if (paasOption.total <= bestIaasMonthly * thresholds.paasPremiumTolerance) {
    serviceModel = "PaaS";
    serviceRuleId = "S3";
    recommendedPlan = paasOption.name;
    recommendedMonthlyCost = paasOption.total;
    const diffPct =
      bestIaasMonthly > 0
        ? round2(((paasOption.total - bestIaasMonthly) / bestIaasMonthly) * 100)
        : 0;
    const comparisonPhrase =
      diffPct <= 0
        ? `${Math.abs(diffPct)}% cheaper than`
        : `within ${diffPct}% of`;
    serviceReason = `No OS-level control is needed, and PaaS (₹${paasOption.total.toLocaleString("en-IN")}/month) is ${comparisonPhrase} the cheapest IaaS option (${bestIaasLabel} at ₹${bestIaasMonthly.toLocaleString("en-IN")}/month), staying within the 15% managed-platform tolerance while eliminating VM patching and manual scaling.`;
  } else {
    serviceModel = "IaaS";
    serviceRuleId = "S4";
    recommendedPlan = bestIaasLabel;
    recommendedMonthlyCost = bestIaasMonthly;
    const savings = round2(paasOption.total - bestIaasMonthly);
    serviceReason = `Even without OS-level control, ${bestIaasLabel} (₹${bestIaasMonthly.toLocaleString("en-IN")}/month) saves ₹${savings.toLocaleString("en-IN")}/month (>15% cheaper than PaaS at ₹${paasOption.total.toLocaleString("en-IN")}/month), making right-sized IaaS the most cost-effective choice.`;
  }

  const serviceRule = DECISION_RULES.serviceModels.find((r) => r.id === serviceRuleId);
  const deploymentRule = DECISION_RULES.deploymentModels.find((r) => r.id === deploymentRuleId);

  return {
    serviceModel,
    deploymentModel,
    recommendedPlan,
    recommendedMonthlyCost,
    serviceRuleId,
    deploymentRuleId,
    serviceRuleSummary: serviceRule?.condition ?? "",
    deploymentRuleSummary: deploymentRule?.condition ?? "",
    serviceReason,
    deploymentReason,
    summaryText: `Recommended: ${serviceModel} on ${deploymentModel} Cloud (${recommendedPlan} · ₹${recommendedMonthlyCost.toLocaleString("en-IN")}/month).`,
    keyFactors: [
      { label: "OS-Level Control", value: osControlNeeded ? "Required" : "Not required" },
      { label: "Data On Campus", value: dataOnCampus ? "Yes (restricted)" : "No" },
      { label: "Community / Consortium", value: sharedCommunity ? "Yes" : "No" },
      { label: "Peak / Avg Ratio", value: `${peakToAvgRatio}×` },
      { label: "Peak Traffic", value: `${peakRps} req/s` },
      { label: "Total Users", value: users.toLocaleString("en-IN") },
    ],
  };
}

/**
 * Master entry point: computes the complete CloudWise advisory report for a workload.
 */
export function evaluateWorkload(rawInput, config = {}) {
  const params = config.system ?? SYSTEM_PARAMS;
  const rates = config.rates ?? RATE_CARD;
  const thresholds = config.thresholds ?? DECISION_THRESHOLDS;

  const input = {
    name: rawInput.name || "Untitled Workload",
    users: Number(rawInput.users),
    hourlyRps: rawInput.hourlyRps.map((v) => Number(v)),
    storageGb: Number(rawInput.storageGb),
    dataOutGb: Number(rawInput.dataOutGb),
    osControlNeeded: Boolean(rawInput.osControlNeeded),
    dataOnCampus: Boolean(rawInput.dataOnCampus),
    sharedCommunity: Boolean(rawInput.sharedCommunity ?? false),
  };

  if (input.hourlyRps.length !== 24) {
    throw new Error("hourlyRps must contain exactly 24 hourly values.");
  }

  const totalDailyRequests = input.hourlyRps.reduce((sum, r) => sum + r * 3600, 0);
  const peakRps = Math.max(...input.hourlyRps);
  const minRps = Math.min(...input.hourlyRps);
  const avgRps = round2(input.hourlyRps.reduce((a, b) => a + b, 0) / 24);
  const peakHour = input.hourlyRps.indexOf(peakRps);
  const peakToAvgRatio = avgRps > 0 ? round2(peakRps / avgRps) : 1;

  const summary = {
    users: input.users,
    storageGb: input.storageGb,
    dataOutGb: input.dataOutGb,
    peakRps: round2(peakRps),
    minRps: round2(minRps),
    avgRps,
    peakHour,
    peakHourLabel: formatHour(peakHour),
    peakToAvgRatio,
    totalDailyRequests,
  };

  // Shared monthly line items (ABES Cloud Rate Card)
  const storageCost = round2(input.storageGb * rates.storage.ratePerGbMonth);
  const dataOutCost = round2(input.dataOutGb * rates.dataTransferOut.ratePerGb);

  // Elasticity simulations for every VM size + PaaS
  const elasticityByOption = {
    small: simulateElasticity(
      input.hourlyRps,
      rates.iaas.small.capacityRps,
      rates.iaas.small.hourlyRate,
      params
    ),
    medium: simulateElasticity(
      input.hourlyRps,
      rates.iaas.medium.capacityRps,
      rates.iaas.medium.hourlyRate,
      params
    ),
    large: simulateElasticity(
      input.hourlyRps,
      rates.iaas.large.capacityRps,
      rates.iaas.large.hourlyRate,
      params
    ),
    paas: simulateElasticity(
      input.hourlyRps,
      rates.paas.capacityRps,
      rates.paas.hourlyRate,
      params
    ),
  };

  const makeRow = ({
    id,
    name,
    category,
    specs,
    capacityRps,
    compute,
    fixedPeakCompute = null,
    peakInstances = null,
    notes = "",
  }) => ({
    id,
    name,
    category,
    specs,
    capacityRps,
    compute: round2(compute),
    storage: storageCost,
    dataTransferOut: dataOutCost,
    total: round2(compute + storageCost + dataOutCost),
    fixedPeakCompute: fixedPeakCompute === null ? null : round2(fixedPeakCompute),
    peakInstances,
    notes,
  });

  // 1. On-Demand IaaS (Small, Medium, Large)
  const onDemandRows = ["small", "medium", "large"].map((key) => {
    const vm = rates.iaas[key];
    const sim = elasticityByOption[key];
    return makeRow({
      id: vm.id,
      name: `${vm.name} (On-Demand)`,
      category: "iaas-on-demand",
      specs: `${vm.specs} · ₹${vm.hourlyRate}/hr`,
      capacityRps: vm.capacityRps,
      compute: sim.monthlyElasticCompute,
      fixedPeakCompute: sim.monthlyFixedCompute,
      peakInstances: sim.peakInstances,
      notes: `Elastic scaling · saves ₹${sim.monthlySavingsVsFixed.toLocaleString("en-IN")}/mo vs fixed peak (${sim.overProvisioningWastePct}% waste)`,
    });
  });

  // 2. Reserved IaaS (40% off × 720 hrs/month for peak instances)
  const reservedRows = ["small", "medium", "large"].map((key) => {
    const vm = rates.iaas[key];
    const sim = elasticityByOption[key];
    const discountedHourly = vm.hourlyRate * (1 - rates.reserved.discountRate);
    const compute = sim.peakInstances * discountedHourly * rates.reserved.billedHoursPerMonth;
    return makeRow({
      id: `${vm.id}-reserved`,
      name: `${vm.name} (Reserved)`,
      category: "iaas-reserved",
      specs: `${vm.specs} · ₹${round2(discountedHourly)}/hr × 720h`,
      capacityRps: vm.capacityRps,
      compute,
      peakInstances: sim.peakInstances,
      notes: `${rates.reserved.discountRate * 100}% off, billed for all ${rates.reserved.billedHoursPerMonth} hrs/mo for ${sim.peakInstances} peak instance(s)`,
    });
  });

  // 3. PaaS App Instance
  const paasRow = makeRow({
    id: rates.paas.id,
    name: rates.paas.name,
    category: "paas",
    specs: `₹${rates.paas.hourlyRate}/hr · ${rates.paas.capacityRps} req/s`,
    capacityRps: rates.paas.capacityRps,
    compute: elasticityByOption.paas.monthlyElasticCompute,
    fixedPeakCompute: elasticityByOption.paas.monthlyFixedCompute,
    peakInstances: elasticityByOption.paas.peakInstances,
    notes: "Managed auto-scaling, 1 instance at a time",
  });

  // 4. SaaS Subscription
  const saasCompute = input.users * rates.saas.monthlyPerUser;
  const saasRow = makeRow({
    id: rates.saas.id,
    name: rates.saas.name,
    category: "saas",
    specs: `₹${rates.saas.monthlyPerUser}/user/month`,
    capacityRps: "Unlimited",
    compute: saasCompute,
    notes: `Per-user licensing (${input.users.toLocaleString("en-IN")} users); storage & egress shown separately per ABES rate card`,
  });

  // 5. On-Premise Server (= VM Large, amortized over 36 months + ₹3,000/mo upkeep)
  const onPremiseServers = calculateInstancesNeeded(
    peakRps,
    rates.onPremise.capacityRps,
    params
  );
  const monthlyCapexAmortized =
    rates.onPremise.oneTimeCapex / rates.onPremise.amortizationMonths;
  const onPremiseCompute =
    onPremiseServers * (monthlyCapexAmortized + rates.onPremise.monthlyPowerAndUpkeep);
  const onPremiseRow = makeRow({
    id: rates.onPremise.id,
    name: rates.onPremise.name,
    category: "on-premise",
    specs: `${onPremiseServers} server(s) × (₹${round2(monthlyCapexAmortized).toLocaleString("en-IN")} + ₹${rates.onPremise.monthlyPowerAndUpkeep.toLocaleString("en-IN")})`,
    capacityRps: rates.onPremise.capacityRps,
    compute: onPremiseCompute,
    peakInstances: onPremiseServers,
    notes: `₹${(onPremiseServers * rates.onPremise.oneTimeCapex).toLocaleString("en-IN")} capex amortized over ${rates.onPremise.amortizationMonths} mo + upkeep`,
  });

  const costComparison = [
    ...onDemandRows,
    ...reservedRows,
    paasRow,
    saasRow,
    onPremiseRow,
  ];

  // Bonus 1: Mixed Plan Optimizer
  const mixedPlan = computeMixedPlanOptimizer(
    input.hourlyRps,
    storageCost,
    dataOutCost,
    params,
    rates
  );

  // Bonus 2: Break-Even Chart (1–36 months)
  const breakEven = computeBreakEvenAnalysis(
    onPremiseServers,
    storageCost,
    dataOutCost,
    costComparison,
    params,
    rates
  );

  // Pick cheapest overall option for summary badge
  const cheapestOverall = [...costComparison].sort((a, b) => a.total - b.total)[0];
  const cheapestWithMixed =
    mixedPlan.optimal.totalMonthly < cheapestOverall.total
      ? {
          id: "mixed-optimal",
          name: `Mixed ${mixedPlan.optimal.vmName}`,
          total: mixedPlan.optimal.totalMonthly,
        }
      : {
          id: cheapestOverall.id,
          name: cheapestOverall.name,
          total: cheapestOverall.total,
        };

  // Recommendation Engine
  const recommendation = generateRecommendation({
    input,
    summary,
    costComparison,
    mixedPlan,
    thresholds,
  });

  // Primary elasticity simulator view matches recommendation or defaults to PaaS / VM Medium
  const defaultElasticityKey =
    recommendation.serviceModel === "IaaS" ? "medium" : "paas";

  return {
    generatedAt: new Date().toISOString(),
    parametersUsed: { ...params },
    ratesSummary: {
      storageRatePerGbMonth: rates.storage.ratePerGbMonth,
      dataOutRatePerGb: rates.dataTransferOut.ratePerGb,
      reservedDiscountRate: rates.reserved.discountRate,
    },
    input,
    summary,
    lineItems: {
      storage: storageCost,
      dataTransferOut: dataOutCost,
    },
    cheapestOption: cheapestWithMixed,
    recommendation,
    costComparison,
    elasticity: {
      defaultKey: defaultElasticityKey,
      ...elasticityByOption[defaultElasticityKey],
      byOption: elasticityByOption,
    },
    bonuses: {
      mixedPlan,
      breakEven,
    },
  };
}
