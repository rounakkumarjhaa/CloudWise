/**
 * ============================================================================
 *  CloudWise — Single Centralized Configuration File
 *  ABES Engineering College · Fundamental Cloud Computing (25VA302) · Problem 2
 * ============================================================================
 *  IMPORTANT VIVA RULE:
 *  Every system parameter, ABES Cloud Rate Card price, traffic preset, and
 *  decision-rule threshold lives in THIS SINGLE FILE so any value can be
 *  changed in under 10 seconds during the live viva and redeployed.
 */

export const PROJECT_META = {
  appName: "CloudWise",
  subtitle: "Service-Model & Cost Advisor",
  hackathon: "ABES Engineering College Cloud Hackathon 2026",
  courseCode: "25VA302",
  problemNumber: 2,
  studentName: "Rounak Kumar",
  rollNumber: "2500321540157",
  personalVariant: "[INSERT_YOUR_ROLL_NUMBER_VARIANT_IF_APPLICABLE]",
  currency: "INR",
  currencySymbol: "₹",
};

/**
 * Core System Parameters (PDF Section 2)
 */
export const SYSTEM_PARAMS = {
  /** Target CPU/throughput utilisation before scaling up (70% = 0.70) */
  targetUtilisation: 0.70,

  /** Active instance count must never drop below this in any hour */
  minInstances: 1,

  /**
   * Newly requested instances take this many hours to serve traffic.
   * Sudden spikes requiring more instances than the previous hour cause SLA breaches.
   */
  scaleUpDelayHours: 1,

  /** Days per billing month used to scale 24-hour daily cost to monthly cost */
  daysPerMonth: 30,

  /** Total hours per billing month (daysPerMonth × 24) */
  hoursPerMonth: 720,

  /** On-premise hardware amortization horizon in months */
  onPremiseAmortizationMonths: 36,

  /** Max horizon for break-even chart analysis */
  breakEvenMaxMonths: 36,
};

/**
 * ABES Cloud Rate Card — Fictional Pricing in ₹ (PDF Section 3)
 */
export const RATE_CARD = {
  iaas: {
    small: {
      id: "iaas-small",
      name: "IaaS VM Small",
      specs: "2 vCPU, 4 GB RAM",
      hourlyRate: 4, // ₹4 per hour
      capacityRps: 100, // 100 req/s
    },
    medium: {
      id: "iaas-medium",
      name: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB RAM",
      hourlyRate: 8, // ₹8 per hour
      capacityRps: 200, // 200 req/s
    },
    large: {
      id: "iaas-large",
      name: "IaaS VM Large",
      specs: "8 vCPU, 16 GB RAM",
      hourlyRate: 16, // ₹16 per hour
      capacityRps: 400, // 400 req/s
    },
  },

  reserved: {
    /** 40% discount off on-demand hourly price for all VM sizes */
    discountRate: 0.40,
    /** Charged for all 720 hours/month regardless of idle hours */
    billedHoursPerMonth: 720,
  },

  paas: {
    id: "paas",
    name: "PaaS App Instance",
    specs: "Managed runtime, auto-scales 1 instance at a time",
    hourlyRate: 6, // ₹6 per hour
    capacityRps: 150, // 150 req/s
  },

  saas: {
    id: "saas",
    name: "SaaS Subscription",
    specs: "Fully managed per-user cloud software",
    monthlyPerUser: 150, // ₹150 per user per month
    capacityRps: Infinity, // Unlimited
  },

  onPremise: {
    id: "on-premise",
    name: "On-Premise Server",
    specs: "Equivalent to VM Large (8 vCPU, 16 GB RAM)",
    oneTimeCapex: 240000, // ₹2,40,000 one-time per server
    amortizationMonths: 36, // spread over 36 months = ₹6,666.67/month
    monthlyPowerAndUpkeep: 3000, // ₹3,000/month power & upkeep per server
    capacityRps: 400, // 400 req/s (= VM Large)
  },

  storage: {
    ratePerGbMonth: 2, // ₹2 per GB-month
  },

  dataTransferOut: {
    ratePerGb: 5, // ₹5 per GB
  },
};

/**
 * Recommendation Engine Thresholds (shared directly with /how-we-decide)
 */
export const DECISION_THRESHOLDS = {
  /** If peakToAvgRatio >= this AND dataOnCampus && osControlNeeded -> Hybrid */
  hybridBurstRatio: 2.0,
  /** Alternative burst trigger in raw req/s when campus data needs bursting */
  hybridBurstPeakRps: 200,
  /**
   * PaaS is preferred over raw IaaS when PaaS monthly total is within this
   * multiplier of the cheapest IaaS total (1.15 = within 15% premium for zero ops)
   */
  paasPremiumTolerance: 1.15,
  /** Maximum peak-to-average ratio where turnkey SaaS is favored if cheapest */
  saasMaxBurstRatio: 2.5,
};

/**
 * Transparent Decision Rules metadata — single source of truth used by both
 * the Recommendation Engine (src/lib/calculator.js) and /how-we-decide UI.
 */
export const DECISION_RULES = {
  serviceModels: [
    {
      id: "S1",
      priority: 1,
      condition: "OS-level control needed = true",
      outcome: "IaaS",
      rationale:
        "Custom OS kernels, root access, system daemons, or specialized libraries require full virtual machine control that PaaS and SaaS do not expose.",
    },
    {
      id: "S2",
      priority: 2,
      condition:
        "OS-level control = false AND data on campus = false AND SaaS is strictly cheaper than PaaS and best IaaS AND peak-to-average ratio < 2.5",
      outcome: "SaaS",
      rationale:
        "For steady, modest-scale workloads with no low-level customization, a turnkey per-user SaaS subscription minimizes total cost and removes infrastructure management.",
    },
    {
      id: "S3",
      priority: 3,
      condition:
        "OS-level control = false AND PaaS monthly cost ≤ best IaaS monthly cost × 1.15",
      outcome: "PaaS",
      rationale:
        "Managed auto-scaling, built-in patching, and fast deployments justify up to a 15% premium over raw IaaS compute, accelerating small startup teams.",
    },
    {
      id: "S4",
      priority: 4,
      condition:
        "OS-level control = false AND best IaaS monthly cost is >15% cheaper than PaaS",
      outcome: "IaaS",
      rationale:
        "When workload scale or reserved/mixed VM pricing creates >15% savings versus PaaS, right-sized IaaS maximizes cost efficiency.",
    },
  ],
  deploymentModels: [
    {
      id: "D1",
      priority: 1,
      condition:
        "Data must stay on campus = true AND (peak-to-average ratio ≥ 2.0 OR peak req/s > 200)",
      outcome: "Hybrid",
      rationale:
        "Sensitive campus data remains on private/on-premise servers while sudden traffic spikes burst elastically to public cloud capacity.",
    },
    {
      id: "D2",
      priority: 2,
      condition: "Data must stay on campus = true (steady traffic below burst threshold)",
      outcome: "Private",
      rationale:
        "Strict campus data residency paired with predictable demand is best served by dedicated private/on-campus infrastructure.",
    },
    {
      id: "D3",
      priority: 3,
      condition:
        "Data must stay on campus = false AND shared across partner institutions (Community toggle) = true",
      outcome: "Community",
      rationale:
        "Multiple colleges or partner organizations sharing compliance rules can pool governance and cost on a shared community cloud.",
    },
    {
      id: "D4",
      priority: 4,
      condition:
        "Data must stay on campus = false AND Community toggle = false (default)",
      outcome: "Public",
      rationale:
        "With no residency lock-in, public cloud provides on-demand self-service, rapid elasticity, measured pay-as-you-go billing, and the lowest upfront cost.",
    },
  ],
};

/**
 * Built-in 24-hour Traffic Presets (00:00 through 23:00, req/s)
 */
export const TRAFFIC_PRESETS = {
  collegeErp: {
    id: "collegeErp",
    name: "College ERP",
    description:
      "Sharp morning attendance & exam-portal spikes (09:00–12:00), lunch dip, afternoon labs, quiet overnight.",
    users: 1200,
    storageGb: 250,
    dataOutGb: 400,
    osControlNeeded: false,
    dataOnCampus: true,
    sharedCommunity: false,
    hourlyRps: [
      12, 8, 6, 5, 8, 22, 55, 110, 260, 420, 380, 310,
      190, 280, 340, 290, 180, 95, 70, 85, 65, 40, 25, 16,
    ],
  },
  foodDelivery: {
    id: "foodDelivery",
    name: "Food Delivery",
    description:
      "Dual lunch (12:00–14:00) and dinner (19:00–22:00) surges with rapid elasticity demand.",
    users: 2500,
    storageGb: 180,
    dataOutGb: 850,
    osControlNeeded: false,
    dataOnCampus: false,
    sharedCommunity: false,
    hourlyRps: [
      45, 25, 15, 10, 10, 18, 40, 85, 130, 145, 180, 320,
      540, 490, 230, 160, 195, 310, 520, 680, 620, 390, 180, 90,
    ],
  },
  saasStartup: {
    id: "saasStartup",
    name: "B2B SaaS Startup",
    description:
      "Small steady team workload where turnkey SaaS beats owning infrastructure.",
    users: 10,
    storageGb: 40,
    dataOutGb: 60,
    osControlNeeded: false,
    dataOnCampus: false,
    sharedCommunity: false,
    hourlyRps: [
      10, 8, 8, 8, 10, 12, 18, 28, 45, 58, 62, 55,
      48, 56, 60, 54, 42, 30, 22, 18, 15, 14, 12, 10,
    ],
  },
  campusLibrary: {
    id: "campusLibrary",
    name: "Campus Archive (Private)",
    description:
      "Steady internal library archive with strict campus residency — triggers Private Cloud.",
    users: 400,
    storageGb: 500,
    dataOutGb: 120,
    osControlNeeded: false,
    dataOnCampus: true,
    sharedCommunity: false,
    hourlyRps: [
      45, 42, 40, 40, 42, 48, 55, 65, 80, 90, 95, 92,
      85, 88, 92, 86, 78, 70, 62, 58, 54, 50, 48, 46,
    ],
  },
  flashSalePaaS: {
    id: "flashSalePaaS",
    name: "Flash Event Surge",
    description:
      "Near-zero baseline with a sharp evening spike — illustrates extreme over-provisioning waste under fixed peak.",
    users: 600,
    storageGb: 60,
    dataOutGb: 200,
    osControlNeeded: false,
    dataOnCampus: false,
    sharedCommunity: false,
    hourlyRps: [
      5, 5, 5, 5, 5, 5, 8, 12, 18, 22, 25, 30,
      35, 30, 28, 40, 90, 380, 420, 140, 45, 20, 10, 5,
    ],
  },
  aiLabCompute: {
    id: "aiLabCompute",
    name: "Custom OS / ML API",
    description:
      "Steady heavy GPU/CUDA-style runtime needing OS-level control and sustained traffic.",
    users: 450,
    storageGb: 600,
    dataOutGb: 1200,
    osControlNeeded: true,
    dataOnCampus: false,
    sharedCommunity: false,
    hourlyRps: [
      220, 210, 200, 195, 210, 230, 260, 300, 340, 360, 355, 340,
      330, 345, 370, 360, 340, 315, 290, 270, 250, 240, 230, 225,
    ],
  },
  campusConsortium: {
    id: "campusConsortium",
    name: "Inter-College Exam Grid",
    description:
      "Shared platform across AKTU-affiliated colleges illustrating the Community Cloud model.",
    users: 900,
    storageGb: 320,
    dataOutGb: 520,
    osControlNeeded: false,
    dataOnCampus: false,
    sharedCommunity: true,
    hourlyRps: [
      15, 10, 8, 8, 10, 20, 45, 95, 210, 310, 330, 290,
      180, 260, 300, 240, 150, 80, 55, 45, 35, 28, 22, 18,
    ],
  },
};

export const DEFAULT_CONFIG = {
  project: PROJECT_META,
  system: SYSTEM_PARAMS,
  rates: RATE_CARD,
  thresholds: DECISION_THRESHOLDS,
  rules: DECISION_RULES,
  presets: TRAFFIC_PRESETS,
};

export default DEFAULT_CONFIG;
