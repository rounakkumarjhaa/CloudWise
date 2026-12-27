/**
 * Generates and downloads a formatted PDF report of a CloudWise scenario
 * using jsPDF + jspdf-autotable (100% client-side, zero-cost).
 */
import { PROJECT_META } from "@/config/cloudwise.config";
import { formatINR, formatNumber, formatDateTime } from "@/lib/format";

export async function downloadScenarioPDF(result, options = {}) {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const scenarioId = options.scenarioId || "live-draft";
  const createdAt = options.createdAt || result.generatedAt;
  const { input, summary, recommendation, costComparison, elasticity, bonuses } = result;

  // Header Banner
  doc.setFillColor(55, 48, 163);
  doc.rect(0, 0, 210, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("CloudWise — Scenario Advisory Report", 14, 13);
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${PROJECT_META.hackathon} (${PROJECT_META.courseCode}) · Problem ${PROJECT_META.problemNumber}`,
    14,
    20
  );
  doc.text(
    `Student: ${PROJECT_META.studentName} (${PROJECT_META.rollNumber})  |  Generated: ${formatDateTime(createdAt)}`,
    14,
    26
  );

  // Scenario Title & Meta
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text(input.name || "Untitled Workload", 14, 40);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`Scenario ID: ${scenarioId}`, 14, 45);

  // Recommendation Highlight Box
  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(14, 50, 182, 32, 2, 2, "FD");
  doc.setTextColor(55, 48, 163);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("RECOMMENDATION", 19, 57);
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.text(
    `${recommendation.serviceModel}  ·  ${recommendation.deploymentModel} Cloud`,
    19,
    65
  );
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(5, 150, 105);
  doc.text(
    `${recommendation.recommendedPlan}  —  ${formatINR(recommendation.recommendedMonthlyCost, 2)} / month`,
    19,
    72
  );
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Rules Matched: Service Rule ${recommendation.serviceRuleId}  |  Deployment Rule ${recommendation.deploymentRuleId}`,
    19,
    78
  );

  // Reasoning Text
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(8.5);
  const splitServiceReason = doc.splitTextToSize(
    `Service Rationale (${recommendation.serviceRuleId}): ${recommendation.serviceReason}`,
    182
  );
  const splitDeployReason = doc.splitTextToSize(
    `Deployment Rationale (${recommendation.deploymentRuleId}): ${recommendation.deploymentReason}`,
    182
  );
  doc.text(splitServiceReason, 14, 90);
  const afterServiceY = 90 + splitServiceReason.length * 4 + 2;
  doc.text(splitDeployReason, 14, afterServiceY);

  // Workload Inputs Table
  const inputsStartY = afterServiceY + splitDeployReason.length * 4 + 5;
  autoTable(doc, {
    startY: inputsStartY,
    head: [["Workload Parameter", "Value", "Workload Parameter", "Value"]],
    body: [
      ["Users", formatNumber(input.users), "Peak / Avg Traffic", `${summary.peakRps} / ${summary.avgRps} req/s (${summary.peakToAvgRatio}x)`],
      ["Storage", `${formatNumber(input.storageGb)} GB`, "Peak Hour", summary.peakHourLabel],
      ["Data Transfer Out", `${formatNumber(input.dataOutGb)} GB`, "OS-Level Control", input.osControlNeeded ? "Yes" : "No"],
      ["Data Must Stay On Campus", input.dataOnCampus ? "Yes" : "No", "Shared Consortium", input.sharedCommunity ? "Yes" : "No"],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [15, 23, 42] },
    margin: { left: 14, right: 14 },
  });

  // Cost Comparison Table
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 6,
    head: [["Option", "Compute (INR)", "Storage (INR)", "Data Out (INR)", "Total / Month (INR)"]],
    body: costComparison.map((row) => [
      row.name,
      `Rs. ${row.compute.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `Rs. ${row.storage.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `Rs. ${row.dataTransferOut.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `Rs. ${row.total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    ]),
    theme: "striped",
    headStyles: { fillColor: [55, 48, 163], fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: [15, 23, 42] },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: 14, right: 14 },
  });

  // Elasticity & Bonus Summary Table
  const mixed = bonuses?.mixedPlan?.optimal;
  const be = bonuses?.breakEven;
  const breachList =
    elasticity.slaBreachHours.length > 0
      ? elasticity.slaBreachHours.map((b) => b.window).join(", ")
      : "None";

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 6,
    head: [["Elasticity & Bonus Metric", "Result"]],
    body: [
      ["Simulated Reference Option", `${elasticity.capacityRps} req/s instance (effective ${elasticity.effectiveCapacityPerInstance} req/s @ 70%)`],
      ["Fixed Peak vs Elastic Waste", `${elasticity.overProvisioningWastePct}% over-provisioning waste under fixed peak`],
      ["Monthly Savings via Elasticity", `Rs. ${elasticity.monthlySavingsVsFixed.toLocaleString("en-IN", { minimumFractionDigits: 2 })} / month`],
      ["SLA Breach Hours (1h scale-up delay)", `${elasticity.slaBreachCount} hour(s): ${breachList}`],
      [
        "Mixed Plan Optimizer (Bonus)",
        mixed
          ? `${mixed.vmName}: ${mixed.reservedCount} Reserved + up to ${mixed.maxOnDemandCount} On-Demand = Rs. ${mixed.totalMonthly.toLocaleString("en-IN", { minimumFractionDigits: 2 })} / mo`
          : "N/A",
      ],
      [
        "On-Premise Break-Even (Bonus)",
        be?.breakEvenMonth
          ? `Month ${be.breakEvenMonth} vs ${be.referenceCloudName}`
          : `Beyond ${be?.maxMonths ?? 36} months (Cloud cheaper for full 3-year term)`,
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [15, 118, 110], fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: [15, 23, 42] },
    columnStyles: { 0: { cellWidth: 68, fontStyle: "bold" } },
    margin: { left: 14, right: 14 },
  });

  // Footer
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "All costs are simulated using the fictional ABES Cloud Rate Card. No real billing occurs.",
    14,
    288
  );

  const safeSlug = String(input.name || "scenario")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  doc.save(`CloudWise-${safeSlug || "report"}.pdf`);
}
