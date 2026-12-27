/**
 * Natural-Language Workload Parser (Optional AI Bonus — PDF Page 1)
 *
 * Uses Hugging Face Inference API (free, card-free) when HF_API_TOKEN is set.
 * Falls back honestly to a deterministic Smart Local Parser when no token is
 * configured or the upstream free API is unavailable, so the feature works
 * smoothly in live demos and offline testing.
 */
import { TRAFFIC_PRESETS } from "../config/cloudwise.config.js";
import { parseWorkloadInput } from "./validation.js";

function scaleCurve(baseCurve, peakTarget) {
  const maxVal = Math.max(...baseCurve, 1);
  return baseCurve.map((v) => Math.max(1, Math.round((v / maxVal) * peakTarget)));
}

function makeFlatCurve(val) {
  return Array(24).fill(Math.max(1, Math.round(val)));
}

/**
 * Deterministic rule-based NLP extractor for workloads described in plain English.
 */
export function parseWorkloadLocally(text) {
  const raw = String(text || "").trim();
  const lower = raw.toLowerCase();

  // Base curve selection from domain keywords
  let basePreset = TRAFFIC_PRESETS.collegeErp;
  let inferredName = "AI-Parsed Workload";

  if (/food|delivery|restaurant|zomato|swiggy|order|lunch|dinner/.test(lower)) {
    basePreset = TRAFFIC_PRESETS.foodDelivery;
    inferredName = "Food Delivery Platform";
  } else if (/saas|b2b|startup|internal tool|crm|dashboard/.test(lower)) {
    basePreset = TRAFFIC_PRESETS.saasStartup;
    inferredName = "SaaS Startup App";
  } else if (/ml|ai|gpu|cuda|model|training|inference|kernel|custom os/.test(lower)) {
    basePreset = TRAFFIC_PRESETS.aiLabCompute;
    inferredName = "AI / Custom OS Compute";
  } else if (/consortium|inter-college|multi-college|aktu|shared|community|federat/.test(lower)) {
    basePreset = TRAFFIC_PRESETS.campusConsortium;
    inferredName = "Shared College Grid";
  } else if (/archive|library|steady|internal campus|record/.test(lower)) {
    basePreset = TRAFFIC_PRESETS.campusLibrary;
    inferredName = "Campus Archive System";
  } else if (/flash|sale|ticket|result|concert|launch|surge|event/.test(lower)) {
    basePreset = TRAFFIC_PRESETS.flashSalePaaS;
    inferredName = "Flash Event Surge App";
  } else if (/erp|college|university|attendance|exam|student|portal|lms/.test(lower)) {
    basePreset = TRAFFIC_PRESETS.collegeErp;
    inferredName = "College ERP Portal";
  }

  // Extract users
  let users = basePreset.users;
  const usersMatch = lower.match(/(\d[\d,]*)\s*(k)?\s*(?:active\s+|concurrent\s+|daily\s+|monthly\s+)?(?:users?|students?|employees?|seats?|customers?|people)/);
  if (usersMatch) {
    const n = Number(usersMatch[1].replace(/,/g, ""));
    users = Math.max(1, Math.round(usersMatch[2] ? n * 1000 : n));
  }

  // Extract storage (GB / TB)
  let storageGb = basePreset.storageGb;
  const storageMatch = lower.match(/(\d[\d,.]*)\s*(tb|gb)\s*(?:of\s+)?(?:storage|disk|db|database|files?|ssd)/);
  if (storageMatch) {
    const n = Number(storageMatch[1].replace(/,/g, ""));
    storageGb = Math.max(0, Math.round(storageMatch[2] === "tb" ? n * 1000 : n));
  }

  // Extract data transfer out (GB / TB)
  let dataOutGb = basePreset.dataOutGb;
  const transferMatch = lower.match(/(\d[\d,.]*)\s*(tb|gb)\s*(?:of\s+)?(?:data[\s-]?out|transfer|egress|bandwidth|outbound|traffic)/);
  if (transferMatch) {
    const n = Number(transferMatch[1].replace(/,/g, ""));
    dataOutGb = Math.max(0, Math.round(transferMatch[2] === "tb" ? n * 1000 : n));
  }

  // Extract explicit peak req/s if mentioned
  let hourlyRps = [...basePreset.hourlyRps];
  const rpsMatch = lower.match(/(?:peak\s*(?:of\s*)?)?(\d[\d,]*)\s*(?:req\/s|rps|requests?\s*(?:per|\/)\s*s(?:ec(?:ond)?)?)/);
  if (rpsMatch) {
    const peak = Math.max(1, Math.round(Number(rpsMatch[1].replace(/,/g, ""))));
    hourlyRps = /flat|constant|steady|24\/7|uniform/.test(lower)
      ? makeFlatCurve(peak)
      : scaleCurve(basePreset.hourlyRps, peak);
  } else if (/flat|constant|uniform|even traffic/.test(lower)) {
    const avg = Math.round(basePreset.hourlyRps.reduce((a, b) => a + b, 0) / 24);
    hourlyRps = makeFlatCurve(avg);
  } else if (usersMatch && users !== basePreset.users) {
    // Gently scale curve proportionally to user count within reasonable bounds
    const factor = Math.min(5, Math.max(0.25, users / basePreset.users));
    hourlyRps = basePreset.hourlyRps.map((v) => Math.max(1, Math.round(v * factor)));
  }

  // Extract booleans
  const osNegated = /(no|without|don'?t need|not need)\s+(?:os|root|kernel|custom os)/.test(lower);
  const osPositive = /(os[\s-]level|root access|custom kernel|custom os|system daemon|ssh|bare[\s-]metal|full vm|docker host)/.test(lower);
  const osControlNeeded = osNegated ? false : osPositive ? true : basePreset.osControlNeeded;

  const campusNegated = /(no campus|public cloud|not on campus|outside campus|anywhere)/.test(lower);
  const campusPositive = /(on[\s-]?campus|stay on campus|data residency|in[\s-]?house|local campus|strict privacy|compliance|private data|confidential|college server)/.test(lower);
  const dataOnCampus = campusNegated ? false : campusPositive ? true : basePreset.dataOnCampus;

  const communityPositive = /(community cloud|consortium|shared across colleges|partner colleges|multiple universities|inter[\s-]?college|shared governance)/.test(lower);
  const sharedCommunity = communityPositive ? true : basePreset.sharedCommunity;

  // Use concise first 45 chars if user wrote a distinctive name phrase
  const namedMatch = raw.match(/^(?:a|an|my|our)?\s*([A-Za-z0-9][A-Za-z0-9\s/&+-]{2,36}?)\s+(?:app|portal|platform|system|site|service|api|with|for)\b/i);
  if (namedMatch) {
    inferredName = `${namedMatch[1].trim()} Workload`.slice(0, 60);
  }

  return {
    name: inferredName,
    users,
    storageGb,
    dataOutGb,
    osControlNeeded,
    dataOnCampus,
    sharedCommunity,
    hourlyRps,
  };
}

/**
 * Calls free, card-free Hugging Face Router API if HF_API_TOKEN is present.
 * Returns null if token missing or API fails so caller can fall back cleanly.
 */
export async function parseWorkloadWithHuggingFace(description) {
  const token = process.env.HF_API_TOKEN;
  if (!token) return null;

  const model = process.env.HF_MODEL || "Qwen/Qwen2.5-7B-Instruct";
  const endpoint = "https://router.huggingface.co/v1/chat/completions";

  const systemPrompt = `You convert plain-English cloud workload descriptions into STRICT JSON only (no markdown, no explanation).
Output exact JSON schema:
{
  "name": string (short workload name, <= 60 chars),
  "users": integer (>= 1),
  "storageGb": number (>= 0),
  "dataOutGb": number (>= 0),
  "osControlNeeded": boolean,
  "dataOnCampus": boolean,
  "sharedCommunity": boolean,
  "hourlyRps": array of EXACTLY 24 non-negative integers representing 00:00 through 23:00 requests/second
}
Rules:
- Mention of food delivery -> lunch (12-14) and dinner (18-22) spikes.
- Mention of college ERP/portal/exam -> morning (8-12) and afternoon (13-16) spikes.
- Mention of root/kernel/OS-level/GPU/custom packages -> osControlNeeded=true.
- Mention of campus residency/privacy/on-prem/college servers -> dataOnCampus=true.
- Mention of consortium/shared across colleges -> sharedCommunity=true.
- Convert TB to GB (1 TB = 1000 GB).`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: description },
        ],
        temperature: 0.1,
        max_tokens: 450,
      }),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return null;

    // Extract JSON object even if wrapped in code fences
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const candidate = JSON.parse(jsonMatch[0]);
    const validated = parseWorkloadInput(candidate);
    if (!validated.ok) return null;

    return {
      workload: validated.data,
      model,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
