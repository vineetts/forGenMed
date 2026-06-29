# forGenMed — Project Overview

AI-powered OSCE practice for Australian medical students. This document captures the
**business model**, **technology strategy & architecture**, the **key decisions**
(made / deferred / removed), and the **RAID** log (Risks, Assumptions, Issues,
Dependencies).

> Status legend: ✅ built · 🔜 deferred (planned) · ❌ removed / won't-do · 💡 proposed (not yet decided)

---

## 1. Business Model

### 1.1 Problem & value proposition
Australian medical students get too little **repeatable, high-quality OSCE practice**
between scheduled hospital sessions. Peer practice is inconsistent and most online OSCE
prep (e.g. Geeky Medics, emedici) lacks **Australian context** (Medicare/PBS, ED vs ER,
bulk billing, cultural safety). forGenMed gives **on-demand AI simulated-patient
practice with examiner-grade feedback and coaching**, anchored in the AU clinical
environment.

**One-liner:** "Pass your OSCE with confidence, not luck."

### 1.2 Target customers (segments)
- **Primary:** AU medical students (Years 3–6) at USyd, UNSW, Monash, UniMelb, UQ, etc.
- **Secondary (🔜):** IMGs sitting the AMC clinical exam; interns/RMOs; college trainees (RACGP/RACP).
- **B2B (💡):** Medical schools / clinical schools licensing the platform for cohorts.

### 1.3 Revenue model (💡 proposed)
Freemium SaaS with three tiers, plus an institutional track:

| Tier | Who | AI | Price (💡) |
|---|---|---|---|
| **Free** | Trial / casual | Haiku (cheap) | AU$0 |
| **Premium** | Exam-season students | Sonnet (best feedback) | AU$10–20/mo |
| **BYO key** | Power users / institutions | User's own Anthropic key | platform fee only |
| **Institutional (B2B)** | Med schools | Sonnet, SSO, cohort analytics | per-seat / annual licence |

- **BYO-key** is architecturally supported (`users.modelConfig`) — lets cost-sensitive or
  institutional users pay Anthropic directly while we charge a thin platform fee.
- **Seasonality:** revenue spikes around end-of-year and final-year OSCEs; annual plans and
  institutional licences smooth this.

### 1.4 Cost structure
- **Variable (dominant):** AI inference. ~**AU$0.10–0.25 per attempt** on Sonnet (patient +
  examiner) *with prompt caching*; near-zero on the mock/free tier. Prompt caching on the
  patient system prompt cuts per-turn cost ~70%.
- **Fixed-ish (low at MVP):** Vercel (hosting), Neon (Postgres), Clerk (auth) — all have
  generous free tiers; Helicone (LLM observability) optional.
- **One-off / human:** clinician time to author & sign off cases (~1–2 hrs/case).

### 1.5 Unit economics (illustrative 💡)
At AU$15/mo premium and ~40 attempts/user/month on Sonnet (~AU$6 AI cost) → gross margin
~60%. Free tier runs on Haiku/mock to keep CAC-adjacent costs near zero. Margin improves
sharply with prompt caching, Haiku for the patient, and BYO-key users.

### 1.6 Go-to-market (💡)
1. **Bottom-up:** med-student Discords/Facebook groups, university med-society partnerships,
   "share a station" virality, free tier.
2. **Content/SEO:** the case library + a marketing site → organic search for "OSCE practice".
3. **Top-down (later):** pilots with one or two clinical schools → institutional licences.

### 1.7 Moat / differentiation
- **Australian-specific** content and clinical vernacular (hard for global incumbents to match well).
- **Coaching, not just testing** — transcript-referenced feedback + weak-area tracking.
- **Psychologically real patients** — ICE, hidden agendas, personas.
- **Provider-agnostic AI** (mock ↔ Haiku ↔ Sonnet ↔ BYO) → cost flexibility and resilience.
- **Content-as-code** library → fast, reviewable, clinician-authored expansion.

---

## 2. Technology Strategy

### 2.1 Principles
1. **Single full-stack app, ship fast** — one Next.js deploy unit, minimal moving parts (solo→small team).
2. **Env-gated modes** — `DEMO_MODE` / `MOCK_AI` / DB-driver detection let the *same* codebase
   run keyless demo or full production with no branching of logic. Production behaviour is
   unchanged when the flags are unset.
3. **AI-provider-agnostic** — model tiering + mock fallback behind one seam (`getAnthropic` /
   `resolveModels`); a real key is a one-env-var switch.
4. **Content-as-code** — OSCE cases are version-controlled YAML, Zod-validated, seeded via
   script. Clinicians author in their editor with PR review, not a DB admin UI (MVP).
5. **Structured, reproducible AI** — examiner uses forced tool-use (strict JSON), and prompts/
   models are hashed/stored per attempt for reproducibility and offline re-scoring.

### 2.2 Stack & rationale
| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TS + React 19** | Streaming UIs, Server Actions + Route Handlers, single deploy, Vercel-native |
| Styling | **Tailwind + shadcn-style primitives** | Fast, own the component code |
| DB | **Postgres on Neon** (HTTP driver) | Serverless-friendly, branch-per-PR, no vendor auth lock-in |
| Local/demo DB | **node-postgres** branch in `db.ts` | Neon HTTP driver can't reach a plain local PG; auto-detected by URL |
| ORM | **Drizzle** | Zero cold-start, SQL-first, full TS inference (beats Prisma on serverless) |
| Auth | **Clerk** (bypassed in demo) | Fastest to ship; org/SAML path for institutions |
| AI | **Anthropic Claude** via `@anthropic-ai/sdk` | Haiku (free), Sonnet (premium), BYO key; mock fallback |
| Validation | **Zod** | Env, case YAML, and examiner structured-output schema |
| Hosting | **Vercel** + Neon | Generous free tiers, one bill at MVP scale |
| Observability | **Sentry / Helicone / Vercel Analytics** (🔜 wiring) | LLM cost + error tracking |

### 2.3 AI strategy
- **Patient simulator:** 5-block, cache-friendly system prompt (role rules · persona ·
  clinical ground truth · Australian context · speaking style). Anti-prompt-injection guard
  wraps every student utterance in `<student_utterance>` tags. Streams token-by-token.
- **Examiner:** single non-streaming call with `tool_choice` forcing a `submit_score` tool
  (Zod-derived JSON schema) → guaranteed-parseable, rubric-shaped output; full raw response
  persisted for offline re-scoring.
- **Mock mode:** scripted patient (keyword-matched from the case's clinical facts) + a
  rubric-shaped canned score, so demos and the free tier work with **no key**.

### 2.4 Why Vercel + Neon (the two hosting bets)

**Why Vercel (hosting/compute)**
- **Next.js is made by Vercel** → first-class, zero-config support for the exact features this
  app leans on: streaming responses, Server Actions, RSC, image optimisation, edge/serverless.
- **Git-push-to-deploy + automatic preview deployments per PR** → fast iteration and easy
  sharing (every PR gets its own URL). This is what made the demo deploy turnkey.
- **No ops** — serverless scaling, built-in CDN, env-var management, and analytics with zero
  infrastructure to run. Generous free/hobby tier for an early product.
- *Alternatives considered:* Netlify (similar, less Next-native); Cloudflare Pages/Workers
  (cheaper at scale but more friction with Next 15 server features); a VPS/Docker (more control,
  more ops — rejected for solo speed); Railway/Render (fine, but no Next-native edge).
- *Trade-off / lock-in:* some Vercel niceties are platform-specific, but **Next.js itself is
  open-source and portable**, so the app can move to another host if economics change.

**Why Neon (database)**
- **Serverless Postgres that scales to zero** — pay-per-use and instant provisioning suit an
  early, spiky-usage product (med-ed traffic spikes around exams).
- **Database branching** — a branch (with isolated data) per PR/preview makes schema changes and
  preview environments safe; pairs naturally with Vercel's preview deploys.
- **Serverless HTTP driver** — designed for serverless/edge functions, avoiding the
  connection-pool exhaustion that classic Postgres hits behind lambdas (the reason `src/lib/db.ts`
  routes Neon URLs to the HTTP driver).
- **Standard Postgres, not a proprietary engine** — full `jsonb`/enum support (which the schema
  relies on) and **no lock-in**: portable to RDS, Cloud SQL, Supabase, or self-hosted Postgres.
- **One-click Vercel integration** and a generous free tier.
- *Alternatives considered:* Supabase (excellent, but bundles auth/storage we don't need since
  Clerk handles auth; Neon's branching + serverless driver fit better); PlanetScale (MySQL, and
  we want Postgres features); Vercel Postgres (literally Neon underneath); RDS/Cloud SQL (more
  ops, no scale-to-zero); Turso/SQLite (weaker for concurrent relational writes).
- *Trade-off:* serverless cold starts (mitigated by the HTTP driver) and the HTTP driver can't
  reach a plain local Postgres — handled by the `node-postgres` branch in `db.ts` for local/demo.

**Why they pair well:** both are serverless, scale-to-zero, free-tier-generous, and integrate in
one click; together they give a **single low-cost bill, preview environments per PR, and no
servers to manage** — ideal for a solo-to-small-team MVP — while staying on open standards
(Next.js + Postgres) so neither is a one-way door.

---

## 3. Architecture

### 3.1 System diagram
```
Browser (React client components)
  ├─ Case browser / filters
  ├─ Station runner: streaming chat + countdown timer   ← fetch() SSE-style stream
  └─ Scorecard / dashboard
        │  Server Actions + Route Handlers (HTTPS / streaming)
        ▼
Next.js app (Vercel)
  ├─ /app/(app)/…            auth-gated pages (RSC)
  ├─ /app/api/patient/stream  POST → stream patient reply (Claude or mock)
  ├─ /app/api/examiner/score  (via end-attempt action) → structured score
  ├─ middleware.ts            Clerk guard  (bypassed when DEMO_MODE)
  └─ env-gated demo/mock seams
        │  Drizzle                         │  @anthropic-ai/sdk
        ▼                                  ▼
Neon Postgres                         Claude  (haiku / sonnet / BYO)  — or MOCK
  users, cases, stations, rubrics,
  attempts, scores, score_feedback
```

### 3.2 Data model (Drizzle, `drizzle/schema.ts`)
`users` · `cases` · `stations` · `rubrics` · `attempts` · `scores` · `score_feedback`
- A **case** is the station-type-agnostic clinical scenario (persona + clinical ground truth +
  red flags + differentials + AU context, all typed JSONB).
- A **station** presents a case through a station type (`history_taking` only in MVP) with a
  door note, time limit, and a **rubric**.
- An **attempt** stores the transcript + the patient model/prompt-hash; a **score** stores the
  examiner verdict (weighted sections, communication, coaching tips, raw response).
- **Rubric** schema is flexible JSONB: weighted sections, `must_pass` gates, granular criteria.

### 3.3 Core request flow (a station)
`start-attempt` action → creates `attempts` row → station runner → each turn POSTs to
`/api/patient/stream` (streams reply, persists transcript) → `end-attempt` action runs the
examiner (`scoreAttempt`) → writes `scores` → redirect to the scorecard.

### 3.4 Deployment topology
- **Demo (hosted):** Vercel + Neon, `DEMO_MODE`/`MOCK_AI` on. `vercel.json` build command runs
  `db:migrate && seed:cases && build` so the DB **self-initialises** on deploy (idempotent).
- **Production (future):** same app, flags off → Clerk auth + Neon + real Claude.
- **CI:** GitHub Actions `ci.yml` (typecheck + build, no secrets). `deploy.yml` is a Vercel
  deploy gated behind `ENABLE_VERCEL_DEPLOY` (skips cleanly until opted in).

---

## 4. Key Decisions

### 4.1 Made ✅ (with rationale)
- **Narrow & deep MVP — history-taking only.** Prove the AI-patient + examiner loop on one
  station type before breadth.
- **Australian-first content.** Suburbs, PBS brand names, bulk-billing/ED setting, ATSI social-hx framing.
- **Next.js single app; Drizzle over Prisma; Neon over Supabase; Clerk for auth.** DX + serverless fit.
- **Cases as version-controlled YAML** (not a DB admin UI) — clinician authoring via PR review.
- **Examiner via forced tool-use (structured JSON)** + persisted raw response for reproducibility.
- **Env-gated demo mode + mock AI** — run keyless; flip to real Claude with one env var.
- **node-postgres driver branch** so the same code runs on local PG and Neon.
- **Squash-merge workflow; turnkey self-seeding Vercel deploy.**
- **Tiered AI + BYO-key** modelled in the schema from day one.

### 4.2 Deferred 🔜 (planned, not yet built)
- Voice input/output (Web Speech → Deepgram/ElevenLabs).
- More station types: examination, communication/counselling, procedural, data interpretation.
- University-specific rubric variants (USyd Stage 3, Monash Year 4, …).
- ATSI-**protagonist** cases (pending a qualified cultural reviewer — see Risks).
- Payments/subscriptions (Stripe); AI-assisted case-authoring UI; OSCE circuit mode.
- Progress analytics / weak-area tracking beyond the basic dashboard; spaced repetition.
- Observability wiring (Sentry/Helicone), ESLint in CI, e2e test suite, examiner eval harness
  (σ < 4% consistency target).
- IMG/AMC and trainee segments.

### 4.3 Removed / Won't-do ❌
- **tRPC** — Server Actions + Route Handlers suffice.
- **Global state lib (Redux/Zustand)** — RSC + local state enough.
- **Microservices** — single app; one developer.
- **Self-hosted / fine-tuned LLM** — burns money and time vs. hosted Claude.
- **Real-time multiplayer OSCE between students** — very hard, low value.
- **Custom STT model.**

---

## 5. RAID Log

### 5.1 Risks (and mitigations)
| # | Risk | Likelihood/Impact | Mitigation |
|---|---|---|---|
| R1 | **Clinical accuracy / liability** — wrong content harms learning or exposes legal risk | Low/High | "Educational only" disclaimer; clinician sign-off per published case; align to RACGP/AMC/eTG |
| R2 | **Examiner score inconsistency** erodes trust | Med/High | Forced structured output; extended thinking; planned eval harness (σ < 4% over N=5 reruns); "How we mark" transparency |
| R3 | **AI cost** scales with usage | Med/Med | Prompt caching (~70%↓), Haiku for free tier, mock mode, BYO-key, per-user cost via Helicone |
| R4 | **ATSI representation** done poorly | Low/High | Cultural-safety framing in all cases; defer ATSI-protagonist personas until AHW/RACGP reviewer engaged |
| R5 | **Vendor lock-in** (Clerk/Neon/Vercel/Anthropic) | Low/Med | Thin seams (auth helper, db driver branch, AI resolver); Drizzle is portable; BYO-key |
| R6 | **Content throughput** — cases need clinician time | Med/Med | YAML authoring + (planned) AI-assisted drafter for clinician review |
| R7 | **Competition** (Geeky Medics AI, emedici) | Med/Med | AU-specific depth, coaching focus, institutional pilots |
| R8 | **GitHub Actions quota** blocks CI (current) | High/Low | Verify builds locally; make repo public or top up Actions minutes |

### 5.2 Assumptions
- A1: Students will pay AU$10–20/mo (or schools will license) for high-quality, AU-specific practice.
- A2: Mock AI is "good enough" to demo the UX; real Claude is materially better and worth the cost.
- A3: A clinician (you) authors & signs off cases; quality > quantity early.
- A4: History-taking is the highest-value first station type for AU OSCEs.
- A5: The standard rubric covers ~80% of AU schools; per-uni variants are a Phase-2 refinement.
- A6: Prompt caching + Haiku keep unit economics viable at the proposed price points.

### 5.3 Issues (open, now)
- I1: **GitHub Actions is quota-blocked** on the account → CI won't run on PRs. *Owner: you* (billing/make public). Build verified locally.
- I2: **No Anthropic key in the sandbox** → demo runs on mock AI only here. *Owner: you* (provide key to switch to real Claude).
- I3: **Hosted demo not yet live** — in progress: Neon created, Vercel import underway. *Owner: you + me.*
- I4: **Sandbox can't expose a live port** (egress allowlisted) → no link to the in-sandbox instance; hence the Vercel+Neon deploy path.
- I5: **Observability, tests, examiner eval harness not yet wired.** *Owner: me, when prioritised.*

### 5.4 Dependencies
- **External services:** Anthropic API, Neon (Postgres), Vercel (hosting), Clerk (auth, prod), GitHub (repo/CI).
- **Human:** clinician authoring + sign-off; (for ATSI content) an Aboriginal Health Worker / RACGP cultural reviewer.
- **Internal/technical:** Drizzle migrations applied before seed; `content/cases/*.yaml` bundled at build for runtime/seed; env flags set correctly per environment.
- **Commercial (later):** payment processor (Stripe), domain (`forgenmed.com.au`), institutional agreements.

---

## 6. Strategy & System-Design Playbook (elements to master)

Higher-order topics beyond the build itself — the difference between "a working app" and a
durable product/company. Extra markers here: 🔴 **critical (medical product)** · 🟠 **decide early**.

### 6.1 Business strategy / model / development
- **Regulatory positioning 🔴** — There is a bright line between *education* and a regulated
  **Software as a Medical Device (SaMD)** under the **TGA**. forGenMed must stay firmly on the
  "exam practice / education" side — never "diagnostic" or "clinical decision support."
  Marketing wording, disclaimers, and feature scope all keep you on the safe side. Getting
  this wrong is existential.
- **Privacy & data protection 🔴** — Student data is sensitive under the **Privacy Act 1988 /
  Australian Privacy Principles**, and transcripts go to a US AI provider. Needs: a real
  Privacy Policy, data-residency awareness (Neon/Anthropic), **no real patient PII to the
  LLM**, and Anthropic's **zero-retention / no-training** settings. Schools will ask before buying.
- **The data flywheel = the real moat** — Code is copyable; the **curated case library +
  anonymised interaction data** is not. Attempts reveal what students miss, which cases
  discriminate, and where the examiner is inconsistent → better content/rubrics → better
  product → more users. Already capturing transcripts/scores; design to exploit them.
- **Metrics & a North Star** — e.g. *stations completed per active student per week*. Track
  **activation** (first station finished), **retention** (D7/D30 and *cohort retention around
  exam season*), **free→paid conversion**, **NPS**. Usage is spiky (exam cycles); annual + B2B smooth it.
- **Pricing & monetization depth** — willingness-to-pay (price-sensitive students who spend
  big near exams), anchoring vs Geeky Medics/AMBOSS, freemium-gating design, and a **B2B
  land-and-expand** motion (one clinical school → whole faculty).
- **Distribution & trust** — med ed is trust-driven: a **clinical advisory board**, KOL
  endorsements, and **AMSA / university med-society** partnerships beat ads. Trust *is* the GTM.

### 6.2 Tech strategy
- **LLMOps — treat AI quality as engineering 🔴** — Prompts silently regress. Need a **golden
  eval set** (known transcripts → expected score bands), **automated evals** on prompt/model
  changes, **prompt + model versioning** (already hashed per attempt), and **regression gates**.
  The "examiner consistency" risk is really an LLMOps problem.
- **AI cost governance** — per-user **rate limits**, **spend caps**, **model routing**
  (Haiku/Sonnet by tier), **prompt caching** (built), **abuse detection**. The public-demo +
  real-AI + no-auth cost exposure is one instance of this discipline.
- **Multi-provider AI / vendor risk** — single-vendor on Anthropic today (fine); keep the
  provider seam thin (done) to add OpenAI/Google as fallback or price arbitrage. Same logic for
  Clerk/Neon/Vercel — each a swappable seam.
- **Security posture** — secrets management, **PII minimisation to the LLM**, authn/authz
  hardening, input validation (prompt-injection guard exists), abuse/cost controls. Ongoing, not one-off.

### 6.3 System design
- **Name your NFRs** — latency (streaming UX), availability, scalability, security, cost,
  observability, and two that get forgotten: **accessibility (WCAG 2.2 AA)** and **mobile-first**
  (students live on phones; an ed product has an accessibility obligation).
- **Reliability patterns** — **idempotency** (don't double-charge an AI retry), retries with
  backoff, **graceful degradation** (AI down → mock fallback seam exists), timeouts. Consider
  making **examiner scoring asynchronous** (job/queue) so a slow Claude call can't fail "end station."
- **Multi-tenancy — decide early 🟠** — when a *school* buys you need cohort isolation, per-school
  rubrics, admin dashboards, data separation. Choose the model now (shared-schema `tenant_id`
  vs schema-per-tenant) even before building it; it's costly to retrofit.
- **Migration & release safety** — forward-only, **zero-downtime migrations**, **feature flags**
  (ship dark, enable per cohort), rollback. Note the trade-off: `vercel.json` auto-migrate means
  a bad migration blocks deploys.
- **Testing pyramid + load testing** — unit → integration → e2e (Playwright) → **AI evals** (the
  new layer) → occasional **load tests** before a big exam-week cohort.

### 6.4 Architecture design
- **Modular monolith is correct** — extract a service only when a part has a different scaling
  profile or team boundary (e.g. a heavy analytics/eval pipeline). Premature microservices kill solo projects.
- **Bounded contexts (DDD-lite)** — keep clean seams even in one app: *Content* (cases/rubrics),
  *Simulation* (patient/examiner AI), *Assessment* (attempts/scores), *Identity* (auth/tenancy),
  *Analytics*. Mostly there; naming it keeps it clean as it grows.
- **Event-driven analytics** — emit events (`station_started`, `criterion_missed`) into an
  append-only log → powers the data flywheel and per-uni insights without bloating the transactional schema.
- **Content & rubric versioning + reproducibility** — already hash prompts/models per attempt;
  extend to **versioned rubrics/cases** so a score is always reproducible and rubric changes are
  A/B-able. Both a quality and a trust feature ("here's exactly how you were marked").
- **12-Factor / config discipline** — config in env (✅), stateless processes (✅), logs as
  streams, dev/prod parity (env-gated modes are a strength). A good checklist as you scale.

### 6.5 What to internalise first (ranked)
1. **Regulatory + privacy** — medical = different rules. 🔴
2. **LLMOps / evals** — your product quality *is* AI quality. 🔴
3. **The data flywheel** — your only durable moat.
4. **Multi-tenancy decision** — cheap now, costly later. 🟠
5. **Metrics + retention** — run it like a business, not a project.

---

*Built incrementally with Claude Code. Business-model figures marked 💡 are proposals for
discussion, not finalised decisions. Architecture and "Made" decisions reflect what is in the
codebase today.*
