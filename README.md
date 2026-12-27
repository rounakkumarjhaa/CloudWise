# CloudWise — Service-Model & Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise: Service-Model & Cost Advisor
- **Student Name:** Rounak Kumar
- **Roll Number:** `2500321540157`
- **Personal Roll-Number Variant:** `[INSERT_YOUR_ROLL_NUMBER_VARIANT_IF_APPLICABLE]`
- **Problem Chosen:** Problem 2 — CloudWise (ABES Engineering College Cloud Hackathon 2026 · 25VA302)
- **Summary (≤ 15 words):** Advises startups on cloud service models, deployment models, elastic scaling, and monthly costs.

## 2. System Parameters

All system parameters, ABES Cloud Rate Card prices, decision thresholds, and traffic presets are centralized in a single configuration file so any parameter can be updated in under 10 seconds during the live viva:

**Config File Path:** [`src/config/cloudwise.config.js`](src/config/cloudwise.config.js)

| Parameter | Value | Config Key | Behavior / Rule |
| :--- | :--- | :--- | :--- |
| Target Utilisation | `70%` (`0.70`) | `SYSTEM_PARAMS.targetUtilisation` | Effective capacity per instance = `capacity × 0.70` |
| Minimum Instances | `1` | `SYSTEM_PARAMS.minInstances` | Active instances never drop below `1` in any hour |
| Scale-Up Delay | `1 hour` | `SYSTEM_PARAMS.scaleUpDelayHours` | New instances serve traffic starting the next hour (causes SLA breaches on spikes) |
| Billing Month | `30 days` (`720 hours`) | `SYSTEM_PARAMS.daysPerMonth` / `hoursPerMonth` | Daily 24-hour compute cost multiplied by `30` for monthly totals |

**Hourly Instance Formula:**

```text
Instances needed(h) = max(1, ceil(req_per_sec(h) / (instance_capacity * 0.70)))
```

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture.png)

| Layer | Technology & Host | Service Model | Why This Layer Was Chosen |
| :--- | :--- | :--- | :--- |
| **Frontend (UI)** | Next.js (App Router, React, Tailwind CSS, Recharts, jsPDF) on **Vercel Hobby** | **PaaS** | Zero-config deployment, instant previews, CDN edge caching, and free hobby hosting. |
| **Backend (API)** | Next.js Serverless API Route Handlers on **Vercel** | **PaaS / FaaS** | Elastic stateless execution on demand with zero server patching or idle cost. |
| **Database** | **Neon Postgres** or **Supabase Postgres** (via `pg` with SSL pooling) | **DBaaS / PaaS** | Fully managed persistent cloud SQL storage for shareable `/scenario/[id]` links with no local disk state. |
| **Object Storage** | Not needed (no binary file uploads; PDFs generated client-side via `jsPDF`) | — | Keeps zero-cost footprint minimal and eliminates storage quota risk. |
| **Source Control** | Public **GitHub** repository (auto-deploys to Vercel) | **SaaS** | Version control, steady commit history, and automatic `VERCEL_GIT_COMMIT_SHA` injection for `/health`. |

**Real-World Rate-Card Insight:** Under the fictional ABES Cloud Rate Card, Reserved Small IaaS (`₹2.40/hr × 720h = ₹1,728/mo`) is 40% discounted relative to On-Demand Small (`₹4/hr`). Consequently, for steady low-burst workloads without SaaS savings, the Recommendation Engine transparently highlights Reserved/Mixed IaaS cost advantages (`Rule S4`) while documenting all rules live on `/how-we-decide`.

## 4. Proof of Zero Cost

Every service used to build, host, and run CloudWise operates strictly on **100% free tiers**:

- **Vercel Hobby Plan** — Free tier for Next.js frontend and serverless API route handlers.
- **Neon Postgres / Supabase Postgres Free Tier** — Free managed serverless Postgres database (`DATABASE_URL` stored in platform env vars).
- **GitHub Free** — Public repository hosting and automatic CI/CD deployment hooks.
- **Open-Source Libraries (MIT/ISC/Apache-2.0)** — Next.js, React, Tailwind CSS, Recharts, Lucide Icons, Zod, `pg`, `jspdf`, `jspdf-autotable`.

**Zero-Cost Statement:** *No credit or debit card was entered, no paid subscription or pay-as-you-go plan was activated, and all ABES Cloud Rate Card costs displayed inside CloudWise are purely simulated.*

## 5. Scaling to 800 Users

If all **800 ABES Engineering College students** open CloudWise simultaneously:

1. **What stays healthy automatically (Elasticity):**
   - **Frontend & static assets** are served from Vercel's global CDN edge, absorbing 800 concurrent page loads effortlessly.
   - **Live calculations (`/` and `POST /api/estimate`)** run pure CPU-bound math with zero database calls and horizontally scale across stateless Vercel serverless functions in milliseconds.
2. **What fails first (Bottlenecks on free tiers):**
   - **Database connection exhaustion:** If 800 users simultaneously save scenarios (`POST /api/scenarios`) or open `/compare` (`GET /api/scenarios`), direct Postgres connections could spike past free-tier limits. To mitigate this, `src/lib/db.js` caps each warm pool to `max: 5` connections and supports **Neon/Supabase pooled connection strings (PgBouncer)** via `DATABASE_URL`.
   - **Cold starts & latency spikes:** Newly spawned serverless functions may experience ~200–800 ms cold starts, and a sleeping free-tier Postgres instance (e.g., Neon auto-suspend) takes ~1–2 s to wake on the first query.
   - **Free-tier API/DB quotas:** Heavy burst reads on `GET /api/scenarios` can consume free compute hours; capping the query to `LIMIT 100` and omitting `result_json` on list views keeps payloads small.
3. **Production hardening path:** Add a connection pooler URL (PgBouncer), HTTP caching (`Cache-Control`) for `/api/config`, and lightweight client-side debouncing for any future server-backed queries.

## 6. Setup and API

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Create local environment file from template
cp .env.example .env.local
# Edit .env.local and add your Neon/Supabase DATABASE_URL and ROLL_NO

# 3. Verify all calculation engine math against the ABES Cloud Rate Card
npm run verify:math

# 4. Run development server
npm run dev
```

*(Optional manual database setup)*: Run [`sql/schema.sql`](sql/schema.sql) in your Neon/Supabase SQL Editor. The app also safely initializes the `scenarios` table automatically on the first database call.

### Environment Variables (`.env.example`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | For saving/loading scenarios | Neon Postgres or Supabase Postgres connection string (SSL enabled automatically for cloud hosts) |
| `ROLL_NO` | Yes | Student roll number returned by `GET /health` and `GET /api/health` |
| `GIT_COMMIT_SHA` | Optional (local) | Optional 7+ char SHA override for local testing; Vercel auto-populates `VERCEL_GIT_COMMIT_SHA` |
| `HF_API_TOKEN` | Optional (AI Bonus) | Free, card-free Hugging Face Inference token for `POST /api/ai-parse` (falls back to Smart Local Parser if blank) |
| `HF_MODEL` | Optional (AI Bonus) | Hugging Face model ID (default: `Qwen/Qwen2.5-7B-Instruct`) |

### REST API Endpoints

#### `GET /health` (rewritten to `GET /api/health`)

Mandatory health check endpoint returning HTTP `200`:

```json
{
  "roll_no": "2500321540157",
  "problem": 2,
  "commit": "a1b2c3d"
}
```

#### `POST /api/estimate`

Validates the workload JSON payload with Zod and returns the full recommendation, 30-day cost breakdown (Compute, Storage, Data Transfer Out), 24-hour elasticity simulation (waste %, savings ₹, exact SLA breach hours), Break-Even analysis, and Mixed Plan Optimizer results.

**Request Payload:**

```json
{
  "name": "College ERP",
  "users": 1200,
  "hourlyRps": [12, 8, 6, 5, 8, 22, 55, 110, 260, 420, 380, 310, 190, 280, 340, 290, 180, 95, 70, 85, 65, 40, 25, 16],
  "storageGb": 250,
  "dataOutGb": 400,
  "osControlNeeded": false,
  "dataOnCampus": true,
  "sharedCommunity": false
}
```

**Response (`200 OK`):** Returns `input`, `summary`, `lineItems`, `cheapestOption`, `recommendation`, `costComparison[]`, `elasticity` (with `timeline[]` and `slaBreachHours[]`), and `bonuses` (`mixedPlan` + `breakEven`). Returns `400 Bad Request` with structured field errors for invalid inputs.

#### `POST /api/scenarios`

Validates the workload payload, runs the calculation engine, persists the scenario in Postgres (`scenarios` table), and returns `201 Created` with a unique shareable `id` and `shareUrl: "/scenario/{id}"`.

#### `GET /api/scenarios`

Lists the latest 100 saved scenarios ordered by newest first. Pass `?full=true` to include full `result` JSON objects (used by `/compare`).

#### `GET /api/scenarios/[id]` and `DELETE /api/scenarios/[id]`

Fetches or deletes a single saved scenario by UUID. Returns `400` for malformed IDs, `404` if not found, and `503` if `DATABASE_URL` is not configured (stateless design — no in-memory fallback).

#### `GET /api/config`

Returns the active centralized configuration from `src/config/cloudwise.config.js` along with database connectivity status (`databaseConfigured: boolean`).

#### `POST /api/ai-parse` *(Optional AI Bonus)*

Accepts `{ "description": "food delivery app for 3000 users with 500 GB storage and 1 TB egress" }`, parses it into validated workload fields + 24-hour `hourlyRps` curve using the free Hugging Face Router API (when `HF_API_TOKEN` is set) or an honest deterministic Smart Local Parser fallback, and returns `{ source, sourceLabel, workload }`.

> **Test Login Credentials:** Not required — CloudWise is an open startup advisor with no login gate. All pages and API routes are directly accessible for evaluation.

## 7. Important Links

- **Live Frontend URL:** https://cloudwise-cost.vercel.app
- **Health Check URL:** https://cloudwise-cost.vercel.app/health
- **Public GitHub Repository:** https://github.com/rounakkumarjhaa/CloudWise
- **2–3 Minute Demo Video:** https://youtu.be/YFUYh4hBxzQ?si=qAbKKKkr6nfU6wTz

## 8. Declaration

I, **Rounak Kumar** (`2500321540157`), declare that this submission for **ABES Engineering College Cloud Hackathon 2026 (Problem 2: CloudWise)** is my individual and original work.

**Transparent AI Tools Disclosure:**

- **Antigravity (Google DeepMind / Gemini):** Used for scaffolding the Next.js project structure, drafting UI components, generating the PNG architecture diagram, writing initial math verification tests, and reviewing README documentation. All rate-card values, system parameters, formulas, and final deployment verification were reviewed and validated directly by me against the official Problem 2 specification PDF.
