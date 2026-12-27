# Cloud Hackathon 2026 — Official Submission Checklist & Form Copy

Copy-paste helper mapped directly to the **ABES Engineering College Cloud Hackathon 2026** email and Page 3 Submission Form.

## Submission Form Fields

| Form Field | Value to Enter |
| :--- | :--- |
| **University Roll Number** | `2500321540157` |
| **Full Name** | `Rounak Kumar` |
| **Section** | `[SELECT: CSE 1 / CSE 2 / CSE 3 / CSE AIML / CSE DS]` |
| **Problem Chosen** | `2 CloudWise` |
| **Deployed Frontend URL** | `https://cloudwiser.vercel.app` |
| **Backend `/health` URL** | `https://cloudwiser.vercel.app/health` |
| **Public GitHub Repository URL** | `https://github.com/rounakkumarjhaa/CloudWiser` |
| **Demo Video Link (2 to 3 min)** | `[UNLISTED_YOUTUBE_OR_GOOGLE_DRIVE_URL_WITH_VIEW_ACCESS]` |
| **Architecture Diagram** | Upload `docs/architecture.png` |
| **Cloud Services Used for Each Layer** | Frontend: Vercel Hobby (PaaS) · Backend: Vercel Serverless API Routes (PaaS/FaaS) · Database: Neon/Supabase Postgres Free Tier (DBaaS) · Object Storage: Not needed · Source Control: GitHub Free (SaaS) · Optional AI Bonus: Hugging Face Inference API free tier (with local parser fallback) |
| **Test Login for Evaluators** | `No login required (public advisor — all pages and APIs accessible directly)` |
| **AI Tools Used and What For** | Antigravity (Google DeepMind / Gemini) for Next.js scaffolding, UI components, PNG architecture diagram, math verification tests, and README drafting. All rate-card values, formulas, parameters, and final checks reviewed and verified directly by me. |
| **Declaration Checkbox** | Tick `Yes` — individual original work |

## Pre-Submission Verification Checklist

- [ ] **Personal Roll-Number Variant** (Email Rule #8): Replace `[INSERT_YOUR_ROLL_NUMBER_VARIANT_IF_APPLICABLE]` in `src/config/cloudwise.config.js` and `README.md` with your assigned variant for roll suffix `57` (if applicable).
- [ ] **Zero-Cost Only:** No credit/debit card entered on Vercel, Neon/Supabase, GitHub, or Hugging Face.
- [ ] **Environment Variables on Vercel:** `DATABASE_URL` and `ROLL_NO=2500321540157` set (plus optional `HF_API_TOKEN`).
- [ ] **No Secrets in Git:** Only `.env.example` committed; `.env.local` ignored.
- [ ] **`/health` Commit Match:** Open `[YOUR_VERCEL_URL]/health` and verify `"roll_no": "2500321540157"`, `"problem": 2`, and `"commit"` matches the latest 7-char GitHub commit hash before the **27 December 2026** deadline.
- [ ] **Steady Git Commits:** Commit incrementally from your own GitHub account.
- [ ] **Post-Submission Freeze:** Do NOT push commits or redeploy after the **27 December 2026** deadline. Open the live URL once daily for 7 days so free tiers stay awake.

## 2–3 Minute Demo Video Script

1. **0:00–0:25:** Intro — name, roll number (`2500321540157`), Problem 2 CloudWise, live URL & `/health` JSON response.
2. **0:25–0:55:** Show **AI Plain-English Auto-Fill** + presets (`College ERP` → Hybrid IaaS, `B2B SaaS Startup` → SaaS Public).
3. **0:55–1:30:** Walk through **30-Day Monthly Cost Table** (Compute, Storage, Data Out separate), **24-Hour Elasticity Simulator** (waste %, savings ₹, exact SLA breach hours + expandable 24-hour table).
4. **1:30–2:00:** Show Bonus Features — **Break-Even Chart**, **Mixed Plan Optimizer**, **Export PDF**, and **REST API cURL drawer** (`POST /api/estimate`).
5. **2:00–2:30:** Click **Save & Share Scenario** → open `/scenario/[id]` → open `/compare` side-by-side → show `/how-we-decide` and `src/config/cloudwise.config.js` (ready for live viva edit!).

## Live Viva Cheat Sheet (3 Minutes)

- **Where are all parameters/prices?** Single file: `src/config/cloudwise.config.js` (`SYSTEM_PARAMS` and `RATE_CARD`). Change one number → push → Vercel auto-redeploys in ~30 seconds!
- **Where is the scaling formula?** `calculateInstancesNeeded()` in `src/lib/calculator.js`.
- **What happens at 800 concurrent students?** CDN serves UI effortlessly; `POST /api/estimate` scales horizontally as stateless serverless functions; Postgres connection pool capped at `max: 5` + Neon/Supabase PgBouncer prevents DB exhaustion; cold starts ~200–800 ms.
- **How is it stateless?** Zero in-memory scenario arrays or local disk writes; all saved scenarios persist in Postgres (`src/lib/db.js`).
